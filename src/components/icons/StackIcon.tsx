import { STACK_SVG, type StackIconName } from '../../../.generated/stack-icons';

export type { StackIconName };

type StackIconProps = {
  name: StackIconName;
  label?: string;
  title?: string;
  className?: string;
};

export function StackIcon({ name, label, title, className }: StackIconProps) {
  return (
    <span
      className={className}
      title={title}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
      dangerouslySetInnerHTML={{ __html: STACK_SVG[name] }}
    />
  );
}
