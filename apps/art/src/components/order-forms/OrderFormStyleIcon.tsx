import {
  CalendarDays,
  FileText,
  Hash,
  ImagePlus,
  Images,
  ListChecks,
  SquareCheck,
  Type,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@hatohui/ui';
import {
  styleOf,
  type BuilderField,
  type QuestionStyle,
} from '@/lib/order-form-builder';

type IconName =
  | QuestionStyle
  | 'idea'
  | 'references'
  | 'gallery'
  | 'terms'
  | 'contact'
  | 'tick';

const ICONS: Record<IconName, LucideIcon> = {
  pictures: Images,
  list: ListChecks,
  text: Type,
  number: Hash,
  date: CalendarDays,
  idea: Type,
  references: ImagePlus,
  gallery: Images,
  terms: FileText,
  contact: UserRound,
  tick: SquareCheck,
};

function iconName(field: BuilderField): IconName {
  switch (field.systemKey) {
    case 'IDEA':
      return 'idea';
    case 'REFERENCES':
      return 'references';
    case 'GALLERY_CONSENT':
      return 'gallery';
    case 'TERMS':
      return 'terms';
    case 'CONTACT':
      return 'contact';
    default:
      return field.kind === 'CHECKBOX' ? 'tick' : (styleOf(field) ?? 'text');
  }
}

export function OrderFormStyleIcon({
  style,
  field,
  className,
}: {
  style?: QuestionStyle;
  field?: BuilderField;
  className?: string;
}) {
  const Icon = ICONS[field ? iconName(field) : (style ?? 'text')];
  return (
    <Icon
      aria-hidden
      className={cn('size-5 shrink-0 text-text-2', className)}
      strokeWidth={1.75}
    />
  );
}
