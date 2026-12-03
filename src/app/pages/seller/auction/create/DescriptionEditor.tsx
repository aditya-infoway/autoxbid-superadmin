import { useEffect, useRef, useState } from "react";
import Quill from "quill";
import "quill/dist/quill.core.css";
import { Button } from "@/components/ui";
import {
  BoldIcon,
  ItalicIcon,
  UnderlineIcon,
  ListBulletIcon,
  NumberedListIcon,
} from "@heroicons/react/24/outline";

type EditorContent = ReturnType<Quill["getContents"]>;

const TOOLS = [
  { label: "Bold", icon: BoldIcon, format: "bold", value: true },
  { label: "Italic", icon: ItalicIcon, format: "italic", value: true },
  { label: "Underline", icon: UnderlineIcon, format: "underline", value: true },
  {
    label: "Bullet list",
    icon: ListBulletIcon,
    format: "list",
    value: "bullet",
  },
  {
    label: "Numbered list",
    icon: NumberedListIcon,
    format: "list",
    value: "ordered",
  },
];

export function DescriptionEditor({
  value,
  onChange,
}: {
  value?: EditorContent;
  onChange: (value: EditorContent | undefined) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const quillRef = useRef<Quill | null>(null);
  const [initialValue] = useState(() => value);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const element = document.createElement("div");
    container.appendChild(element);

    const quill = new Quill(element, {
      placeholder: "Enter vehicle description...",
      formats: ["bold", "italic", "underline", "list"],
    });

    if (initialValue) quill.setContents(initialValue, "silent");
    quill.root.setAttribute("aria-label", "Vehicle Description");
    quill.root.style.minHeight = "10rem";

    const handleChange = () => {
      onChange(quill.getText().trim() ? quill.getContents() : undefined);
    };

    quill.on("text-change", handleChange);
    quillRef.current = quill;

    return () => {
      quill.off("text-change", handleChange);
      quillRef.current = null;
      container.innerHTML = "";
    };
  }, [initialValue, onChange]);

  const applyFormat = (name: string, formatValue: boolean | string) => {
    const quill = quillRef.current;
    if (!quill) return;
    const range = quill.getSelection(true);
    const isActive = quill.getFormat(range)[name] === formatValue;
    quill.format(name, isActive ? false : formatValue, "user");
  };

  return (
    <div>
      <span className="input-label">Vehicle Description</span>
      <div className="dark:border-dark-450 mt-1.5 rounded-lg border border-gray-300">
        <div className="dark:border-dark-450 flex flex-wrap gap-1 border-b border-gray-300 p-2">
          {TOOLS.map((tool) => (
            <Button
              key={tool.label}
              variant="flat"
              isIcon
              className="size-8"
              aria-label={tool.label}
              title={tool.label}
              onMouseDown={(event: React.MouseEvent) => event.preventDefault()}
              onClick={() => applyFormat(tool.format, tool.value)}
            >
              <tool.icon className="size-4.5" />
            </Button>
          ))}
        </div>
        <div ref={containerRef} />
      </div>
    </div>
  );
}
