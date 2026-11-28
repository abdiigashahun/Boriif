"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Undo2,
} from "lucide-react";
import { getDictionary } from "@/i18n";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TiptapEditorProps {
  initialContent: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export function TiptapEditor({
  initialContent,
  onChange,
  placeholder,
}: TiptapEditorProps) {
  const dict = getDictionary("om");

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3],
        },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: {
            rel: "noopener noreferrer nofollow",
            target: "_blank",
          },
        },
      }),
      Image.configure({
        allowBase64: false,
      }),
      Placeholder.configure({
        placeholder: placeholder ?? dict.editor.contentPlaceholder,
      }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class:
          "article-prose min-h-[320px] max-w-none px-4 py-3 focus:outline-none",
      },
    },
    onUpdate({ editor: instance }) {
      onChange(instance.getHTML());
    },
  });

  if (!editor) {
    return (
      <div className="min-h-[380px] rounded-lg border border-input bg-background p-4">
        <div className="h-8 w-full animate-pulse rounded bg-muted" />
      </div>
    );
  }

  function addLink() {
    if (!editor) return;
    const prevUrl = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt(dict.editor.linkUrlPrompt, prevUrl ?? "https://");
    if (url === null) return;
    const trimmed = url.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    if (!trimmed.startsWith("https://") && !trimmed.startsWith("http://")) {
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
  }

  function addImage() {
    if (!editor) return;
    const url = window.prompt(dict.editor.imageUrlPrompt, "https://");
    if (!url) return;
    const trimmed = url.trim();
    if (!trimmed.startsWith("https://")) {
      return;
    }
    editor.chain().focus().setImage({ src: trimmed }).run();
  }

  const tools = [
    {
      label: dict.editor.toolbar.bold,
      icon: Bold,
      active: editor.isActive("bold"),
      onClick: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: dict.editor.toolbar.italic,
      icon: Italic,
      active: editor.isActive("italic"),
      onClick: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: dict.editor.toolbar.heading2,
      icon: Heading2,
      active: editor.isActive("heading", { level: 2 }),
      onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: dict.editor.toolbar.heading3,
      icon: Heading3,
      active: editor.isActive("heading", { level: 3 }),
      onClick: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      label: dict.editor.toolbar.bulletList,
      icon: List,
      active: editor.isActive("bulletList"),
      onClick: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: dict.editor.toolbar.orderedList,
      icon: ListOrdered,
      active: editor.isActive("orderedList"),
      onClick: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: dict.editor.toolbar.blockquote,
      icon: Quote,
      active: editor.isActive("blockquote"),
      onClick: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: dict.editor.toolbar.link,
      icon: Link2,
      active: editor.isActive("link"),
      onClick: addLink,
    },
    {
      label: dict.editor.toolbar.image,
      icon: ImagePlus,
      active: false,
      onClick: addImage,
    },
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-input bg-background">
      <div
        role="toolbar"
        aria-label={dict.editor.contentLabel}
        className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 p-2"
      >
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Button
              key={tool.label}
              type="button"
              variant={tool.active ? "secondary" : "ghost"}
              size="icon"
              aria-label={tool.label}
              title={tool.label}
              aria-pressed={tool.active}
              onClick={tool.onClick}
              className={cn(tool.active && "bg-secondary text-foreground")}
            >
              <Icon className="size-4" />
            </Button>
          );
        })}

        <div className="ml-auto flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={dict.editor.toolbar.undo}
            title={dict.editor.toolbar.undo}
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
          >
            <Undo2 className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={dict.editor.toolbar.redo}
            title={dict.editor.toolbar.redo}
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
          >
            <Redo2 className="size-4" />
          </Button>
        </div>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
