import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { ArtistTermsVersion } from '@prisma/client';
import { Database } from '@/infra/db';
import type {
  TermsEditorDto,
  TermsScopeDto,
  TermsSectionDto,
  TermsVersionDto,
  CurrentTermsDto,
} from '@/modules/artist-terms/dto/artist-terms.dto';
import {
  checkDraft,
  publishProblems,
  readSections,
  sameSections,
  type TermsSection,
} from '@/modules/artist-terms/utils/terms-sections';

type Tx = Prisma.TransactionClient;

/** The version a new order accepts. */
export interface CurrentTerms {
  versionId: string;
}

@Injectable()
export class ArtistTermsService {
  constructor(private readonly db: Database) {}

  /** Every set of terms the artist has: the default plus types with their own. */
  async listScopes(artistId: string): Promise<TermsScopeDto[]> {
    const rows = await this.db.artistTerms.findMany({
      where: { artistId },
      include: {
        currentVersion: { select: { number: true } },
        versions: { where: { publishedAt: null }, select: { id: true } },
      },
    });
    return rows.map((row) => ({
      commissionTypeId: row.commissionTypeId,
      liveNumber: row.currentVersion?.number ?? null,
      hasDraft: row.versions.length > 0,
    }));
  }

  async getEditor(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<TermsEditorDto> {
    await this.assertType(commissionTypeId);
    const terms = await this.findTerms(this.db, artistId, commissionTypeId);
    if (!terms) {
      return {
        commissionTypeId,
        ownTerms: commissionTypeId === null,
        draft: null,
        live: null,
        versions: [],
      };
    }
    const versions = await this.db.artistTermsVersion.findMany({
      where: { termsId: terms.id },
      orderBy: { number: 'desc' },
      include: { _count: { select: { commissions: true } } },
    });
    const draft = versions.find((version) => !version.publishedAt);
    const live = versions.find(
      (version) => version.id === terms.currentVersionId,
    );
    return {
      commissionTypeId,
      ownTerms: true,
      draft: draft
        ? {
            id: draft.id,
            number: draft.number,
            sections: readSections(draft.sections),
            updatedAt: draft.updatedAt.toISOString(),
          }
        : null,
      live: live?.publishedAt
        ? {
            id: live.id,
            number: live.number,
            sections: readSections(live.sections),
            publishedAt: live.publishedAt.toISOString(),
          }
        : null,
      versions: versions.flatMap((version) =>
        version.publishedAt
          ? [
              {
                id: version.id,
                number: version.number,
                publishedAt: version.publishedAt.toISOString(),
                orders: version._count.commissions,
              },
            ]
          : [],
      ),
    };
  }

  /** Saves the working copy; saving what is already live drops the draft. */
  async saveDraft(
    artistId: string,
    commissionTypeId: string | null,
    sections: TermsSectionDto[],
  ): Promise<TermsEditorDto> {
    await this.assertType(commissionTypeId);
    const clean: TermsSection[] = sections.map((section) => ({
      id: section.id,
      title: section.title,
      body: section.body,
      enabled: section.enabled,
    }));
    checkDraft(clean);
    await this.db.$transaction(async (tx) => {
      const terms = await this.ensureTerms(tx, artistId, commissionTypeId);
      const versions = await tx.artistTermsVersion.findMany({
        where: { termsId: terms.id },
        orderBy: { number: 'desc' },
      });
      const draft = versions.find((version) => !version.publishedAt);
      const live = versions.find(
        (version) => version.id === terms.currentVersionId,
      );
      if (live && sameSections(readSections(live.sections), clean)) {
        if (draft) {
          await tx.artistTermsVersion.delete({ where: { id: draft.id } });
        }
        return;
      }
      if (draft) {
        await tx.artistTermsVersion.update({
          where: { id: draft.id },
          data: { sections: clean as unknown as Prisma.InputJsonValue },
        });
        return;
      }
      await tx.artistTermsVersion.create({
        data: {
          termsId: terms.id,
          number: (versions[0]?.number ?? 0) + 1,
          sections: clean as unknown as Prisma.InputJsonValue,
        },
      });
    });
    return this.getEditor(artistId, commissionTypeId);
  }

  /** Makes the draft the version new orders accept. */
  async publish(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<TermsEditorDto> {
    await this.assertType(commissionTypeId);
    await this.db.$transaction(async (tx) => {
      const terms = await this.findTerms(tx, artistId, commissionTypeId);
      const draft = terms
        ? await tx.artistTermsVersion.findFirst({
            where: { termsId: terms.id, publishedAt: null },
          })
        : null;
      if (!terms || !draft) {
        throw new BadRequestException('There are no changes to publish');
      }
      const problems = publishProblems(readSections(draft.sections));
      if (problems.length > 0) throw new BadRequestException(problems[0]);
      await tx.artistTermsVersion.update({
        where: { id: draft.id },
        data: { publishedAt: new Date() },
      });
      await tx.artistTerms.update({
        where: { id: terms.id },
        data: { currentVersionId: draft.id },
      });
    });
    return this.getEditor(artistId, commissionTypeId);
  }

  /** Any of the artist's versions, the draft and switched-off sections included. */
  async getMyVersion(artistId: string, id: string): Promise<TermsVersionDto> {
    const version = await this.db.artistTermsVersion.findFirst({
      where: { id, terms: { artistId } },
    });
    if (!version) throw new NotFoundException('Terms version not found');
    return this.toVersionDto(version, false);
  }

  /** A published version as clients see it. */
  async getPublicVersion(id: string): Promise<TermsVersionDto> {
    const version = await this.db.artistTermsVersion.findFirst({
      where: { id, publishedAt: { not: null } },
    });
    if (!version) throw new NotFoundException('Terms version not found');
    return this.toVersionDto(version, true);
  }

  /** The terms a new order for this type accepts: its own, else the default. */
  async findCurrent(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<CurrentTerms | null> {
    const rows = await this.db.artistTerms.findMany({
      where: {
        artistId,
        currentVersionId: { not: null },
        OR: [
          { commissionTypeId: null },
          ...(commissionTypeId ? [{ commissionTypeId }] : []),
        ],
      },
      select: { commissionTypeId: true, currentVersionId: true },
    });
    const own = rows.find((row) => row.commissionTypeId === commissionTypeId);
    const fallback = rows.find((row) => row.commissionTypeId === null);
    const versionId = (own ?? fallback)?.currentVersionId;
    return versionId ? { versionId } : null;
  }

  async getCurrent(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<CurrentTermsDto> {
    const current = await this.findCurrent(artistId, commissionTypeId);
    return {
      version: current ? await this.getPublicVersion(current.versionId) : null,
    };
  }

  private async toVersionDto(
    version: ArtistTermsVersion,
    clientView: boolean,
  ): Promise<TermsVersionDto> {
    const [terms, next] = await Promise.all([
      this.db.artistTerms.findUniqueOrThrow({
        where: { id: version.termsId },
        select: { artist: { select: { name: true } } },
      }),
      version.publishedAt
        ? this.db.artistTermsVersion.findFirst({
            where: {
              termsId: version.termsId,
              number: { gt: version.number },
              publishedAt: { not: null },
            },
            orderBy: { number: 'asc' },
            select: { publishedAt: true },
          })
        : null,
    ]);
    const sections = readSections(version.sections);
    return {
      id: version.id,
      number: version.number,
      publishedAt: version.publishedAt?.toISOString() ?? null,
      sections: clientView
        ? sections.filter((section) => section.enabled)
        : sections,
      artistName: terms.artist.name,
      replacedAt: next?.publishedAt?.toISOString() ?? null,
    };
  }

  private findTerms(
    db: Tx | Database,
    artistId: string,
    commissionTypeId: string | null,
  ) {
    return db.artistTerms.findFirst({ where: { artistId, commissionTypeId } });
  }

  private async ensureTerms(
    tx: Tx,
    artistId: string,
    commissionTypeId: string | null,
  ) {
    const found = await this.findTerms(tx, artistId, commissionTypeId);
    return (
      found ?? tx.artistTerms.create({ data: { artistId, commissionTypeId } })
    );
  }

  private async assertType(commissionTypeId: string | null): Promise<void> {
    if (!commissionTypeId) return;
    const type = await this.db.commissionType.findUnique({
      where: { id: commissionTypeId },
      select: { id: true },
    });
    if (!type) throw new NotFoundException('Commission type not found');
  }
}
