import {
  useEditor,
  EditorContent,
  type Editor,
  type JSONContent,
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Code,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Undo2,
} from 'lucide-react';

import { cn } from '../../lib/utils';
import { Toggle } from './toggle';
import { Button } from './button';
import { RICH_TEXT_PROSE_CLASSES } from './rich-text-prose';

export interface RichTextFieldProps {
  id?: string;
  value: JSONContent;
  onChange: (value: JSONContent) => void;
  placeholder?: string;
  className?: string;
}

const CORE_TOOL_CLASS = 'size-11 shrink-0 sm:size-8';
const WIDE_TOOL_CLASS = 'hidden sm:inline-flex';

const EMPTY_DOC: JSONContent = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
};

function RichTextField({
  id,
  value,
  onChange,
  placeholder,
  className,
}: RichTextFieldProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: placeholder ?? '' }),
    ],
    content: value.content?.length ? value : EMPTY_DOC,
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        class: 'focus:outline-none min-h-[7rem]',
      },
    },
    onUpdate: ({ editor: updated }) => onChange(updated.getJSON()),
  });

  return (
    <div
      data-slot="rich-text-field"
      className={cn(
        'w-full rounded-md border border-input bg-background shadow-xs transition-[color,box-shadow] outline-none dark:bg-input/30',
        'focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50',
        className,
      )}
    >
      <RichTextToolbar editor={editor} />
      <EditorContent
        editor={editor}
        className={cn(
          'min-h-20 w-full resize-y overflow-auto px-3 py-2 text-base md:text-sm',
          RICH_TEXT_PROSE_CLASSES,
          '[&_.ProseMirror_p.is-editor-empty:first-child::before]:pointer-events-none [&_.ProseMirror_p.is-editor-empty:first-child::before]:float-left [&_.ProseMirror_p.is-editor-empty:first-child::before]:h-0 [&_.ProseMirror_p.is-editor-empty:first-child::before]:text-muted-foreground [&_.ProseMirror_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]',
        )}
      />
    </div>
  );
}

function RichTextToolbar({ editor }: { editor: Editor | null }) {
  if (!editor) return null;

  return (
    <div className="flex items-center gap-1 overflow-x-auto border-b border-input px-1 py-1 sm:flex-wrap">
      <Toggle
        size="sm"
        pressed={editor.isActive('bold')}
        onPressedChange={() => editor.chain().focus().toggleBold().run()}
        aria-label="Bold"
        className={CORE_TOOL_CLASS}
      >
        <Bold />
      </Toggle>
      <Toggle
        size="sm"
        pressed={editor.isActive('italic')}
        onPressedChange={() => editor.chain().focus().toggleItalic().run()}
        aria-label="Italic"
        className={CORE_TOOL_CLASS}
      >
        <Italic />
      </Toggle>
      <Toggle
        size="sm"
        pressed={editor.isActive('strike')}
        onPressedChange={() => editor.chain().focus().toggleStrike().run()}
        aria-label="Strikethrough"
        className={WIDE_TOOL_CLASS}
      >
        <Strikethrough />
      </Toggle>
      <Toggle
        size="sm"
        pressed={editor.isActive('heading', { level: 2 })}
        onPressedChange={() =>
          editor.chain().focus().toggleHeading({ level: 2 }).run()
        }
        aria-label="Heading"
        className={WIDE_TOOL_CLASS}
      >
        <Heading2 />
      </Toggle>
      <Toggle
        size="sm"
        pressed={editor.isActive('bulletList')}
        onPressedChange={() => editor.chain().focus().toggleBulletList().run()}
        aria-label="Bullet list"
        className={CORE_TOOL_CLASS}
      >
        <List />
      </Toggle>
      <Toggle
        size="sm"
        pressed={editor.isActive('orderedList')}
        onPressedChange={() => editor.chain().focus().toggleOrderedList().run()}
        aria-label="Numbered list"
        className={CORE_TOOL_CLASS}
      >
        <ListOrdered />
      </Toggle>
      <Toggle
        size="sm"
        pressed={editor.isActive('blockquote')}
        onPressedChange={() => editor.chain().focus().toggleBlockquote().run()}
        aria-label="Quote"
        className={CORE_TOOL_CLASS}
      >
        <Quote />
      </Toggle>
      <Toggle
        size="sm"
        pressed={editor.isActive('code')}
        onPressedChange={() => editor.chain().focus().toggleCode().run()}
        aria-label="Inline code"
        className={WIDE_TOOL_CLASS}
      >
        <Code />
      </Toggle>
      <div className="mx-1 hidden h-5 w-px bg-border sm:block" />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={!editor.can().undo()}
        onClick={() => editor.chain().focus().undo().run()}
        aria-label="Undo"
        className={WIDE_TOOL_CLASS}
      >
        <Undo2 />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={!editor.can().redo()}
        onClick={() => editor.chain().focus().redo().run()}
        aria-label="Redo"
        className={WIDE_TOOL_CLASS}
      >
        <Redo2 />
      </Button>
    </div>
  );
}

export { RichTextField };
