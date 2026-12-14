export function PublicationMeta({
  published,
  updated,
  className = "",
}: {
  published?: string;
  updated?: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground ${className}`} aria-label="Publication details">
      <span>By Chuhan Qu</span>
      {published && <span>Published {published}</span>}
      {updated && <span>Last updated {updated}</span>}
    </div>
  );
}
