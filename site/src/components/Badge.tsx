export interface BadgeProps {
  /** The word on the badge. */
  label: string;
  /** A number shown beside the word; none when it is 0. */
  count?: number;
  /** The colour of the badge. */
  backgroundColor?: string;
  /** The colour of its text. */
  color?: string;
}

/** A small label with a count, for a status or a number of new items. */
export const Badge = ({ label, count = 0, backgroundColor = 'rgb(22, 82, 160)', color = 'rgb(255, 255, 255)' }: BadgeProps) => (
  <span className="ws-badge" style={{ backgroundColor, color }}>
    {label}
    {count > 0 && <span className="ws-badge__count">{count}</span>}
  </span>
);
