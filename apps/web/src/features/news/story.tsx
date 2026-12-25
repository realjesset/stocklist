import type { Story } from "./feed";

/* What every story has, wherever it is listed. */

export const Headline = ({
  as: Tag,
  story: { headline, link },
}: {
  /** One level below the heading the list is under. */
  as: "h3" | "h4";
  story: Story;
}) => (
  <Tag className="font-heading text-lg leading-snug font-medium text-pretty">
    {link ? (
      <a
        href={link.url}
        target="_blank"
        rel="noreferrer"
        // The whole row opens it.
        className="underline-offset-4 outline-hidden after:absolute after:inset-0 after:rounded-lg hover:underline focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
      >
        {headline}
      </a>
    ) : (
      headline
    )}
  </Tag>
);

export const Summary = ({ story: { summary } }: { story: Story }) =>
  summary !== "" && (
    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{summary}</p>
  );
