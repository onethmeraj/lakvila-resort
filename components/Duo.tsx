/** The two voices of the site: a small plain line, then a big soft one. */
export function Duo({ small, big, as: Tag = "h2", id, className = "" }: { small: string; big: string; as?: "h1" | "h2"; id?: string; className?: string }) {
  return (
    <Tag id={id} className={`duo ${className}`}>
      <span className="duo-small">{small}</span> <span className="duo-big">{big}</span>
    </Tag>
  );
}
