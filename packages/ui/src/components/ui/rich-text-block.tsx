import { useId, useState, type FormEvent, type ReactNode } from 'react';
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
  type JSONContent,
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { Bold, Heading, Italic, Link2, List, ListOrdered } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from './button';
import { Input } from './input';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { RICH_TEXT_PROSE_CLASSES } from './rich-text-prose';

export interface RichTextBlockLabels {
  toolbar: string;
  heading: string;
  bold: string;
  italic: string;
  bullets: string;
  numbers: string;
  link: string;
  linkAddress: string;
  linkSave: string;
  unlink: string;
}

const TOOL_CLASS =
  'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground transition-colors hover:bg-background/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none aria-pressed:bg-background aria-pressed:shadow-xs sm:size-9 [&_svg]:size-[18px]';

function Tool({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={TOOL_CLASS}
    >
      {children}
    </button>
  );
}

function LinkTool({
  editor,
  labels,
}: {
  editor: Editor;
  labels: RichTextBlockLabels;
}) {
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const active = editor.isActive('link');

  const save = (event: FormEvent) => {
    event.preventDefault();
    const value = url.trim();
    const chain = editor.chain().focus().extendMarkRange('link');
    if (!value) chain.unsetLink().run();
    else {
      const href = /^[a-z][a-z0-9+.-]*:/i.test(value)
        ? value
        : `https://${value}`;
      chain.setLink({ href }).run();
    }
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setUrl(
            (editor.getAttributes('link').href as string | undefined) ?? '',
          );
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={labels.link}
          aria-pressed={active}
          className={TOOL_CLASS}
        >
          <Link2 aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-3">
        <form onSubmit={save} className="space-y-2">
          <label className="block text-[13px] font-semibold" htmlFor={inputId}>
            {labels.linkAddress}
          </label>
          <Input
            id={inputId}
            inputMode="url"
            placeholder="https://"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
          <div className="flex justify-end gap-2">
            {active && (
              <Button
                type="button"
                variant="ghost"
                className="h-11"
                onClick={() => {
                  editor
                    .chain()
                    .focus()
                    .extendMarkRange('link')
                    .unsetLink()
                    .run();
                  setOpen(false);
                }}
              >
                {labels.unlink}
              </Button>
            )}
            <Button type="submit" className="h-11">
              {labels.linkSave}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function Toolbar({
  editor,
  labels,
  className,
}: {
  editor: Editor;
  labels: RichTextBlockLabels;
  className?: string;
}) {
  const marks = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      heading: current.isActive('heading'),
      bold: current.isActive('bold'),
      italic: current.isActive('italic'),
      bullets: current.isActive('bulletList'),
      numbers: current.isActive('orderedList'),
    }),
  });
  const divider = (
    <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />
  );
  return (
    <div
      role="toolbar"
      aria-label={labels.toolbar}
      className={cn(
        'flex items-center gap-0.5 overflow-x-auto rounded-lg bg-muted px-1.5 py-1',
        className,
      )}
    >
      <Tool
        label={labels.heading}
        active={marks.heading}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        <Heading aria-hidden />
      </Tool>
      <Tool
        label={labels.bold}
        active={marks.bold}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold aria-hidden />
      </Tool>
      <Tool
        label={labels.italic}
        active={marks.italic}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic aria-hidden />
      </Tool>
      {divider}
      <Tool
        label={labels.bullets}
        active={marks.bullets}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <List aria-hidden />
      </Tool>
      <Tool
        label={labels.numbers}
        active={marks.numbers}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered aria-hidden />
      </Tool>
      {divider}
      <LinkTool editor={editor} labels={labels} />
    </div>
  );
}

export interface RichTextBlockProps {
  id: string;
  value: JSONContent;
  onChange: (value: JSONContent) => void;
  label: string;
  labels: RichTextBlockLabels;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  toolbarClassName?: string;
  contentClassName?: string;
}

/** Rich text with a short toolbar above a separate writing box. */
function RichTextBlock({
  id,
  value,
  onChange,
  label,
  labels,
  placeholder,
  invalid,
  describedBy,
  toolbarClassName,
  contentClassName,
}: RichTextBlockProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [3] },
        code: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
        link: { openOnClick: false, autolink: true },
      }),
      Placeholder.configure({ placeholder: placeholder ?? '' }),
    ],
    content: value.content?.length
      ? value
      : { type: 'doc', content: [{ type: 'paragraph' }] },
    editorProps: {
      attributes: {
        id,
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
        ...(invalid ? { 'aria-invalid': 'true' } : {}),
        ...(describedBy ? { 'aria-describedby': describedBy } : {}),
        class: 'min-h-[5.5rem] focus:outline-none',
      },
    },
    onUpdate: ({ editor: updated }) => onChange(updated.getJSON()),
  });

  return (
    <div className="space-y-3">
      {editor && (
        <Toolbar editor={editor} labels={labels} className={toolbarClassName} />
      )}
      <EditorContent
        editor={editor}
        className={cn(
          'rounded-lg border bg-background px-4 py-3 text-[15px] leading-relaxed transition-[color,box-shadow] focus-within:ring-[3px] focus-within:ring-ring/50',
          invalid ? 'border-destructive' : 'border-input',
          RICH_TEXT_PROSE_CLASSES,
          '[&_a]:underline',
          '[&_.ProseMirror_p.is-editor-empty:first-child::before]:pointer-events-none [&_.ProseMirror_p.is-editor-empty:first-child::before]:float-left [&_.ProseMirror_p.is-editor-empty:first-child::before]:h-0 [&_.ProseMirror_p.is-editor-empty:first-child::before]:text-muted-foreground [&_.ProseMirror_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]',
          contentClassName,
        )}
      />
    </div>
  );
}

export { RichTextBlock };
