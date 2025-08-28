import { Radio } from 'lucide-react';
import { cn } from '@/lib/utils';

type LogoProps = {
  className?: string;
  iconClassName?: string;
};

export function Logo({ className, iconClassName }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Radio className={cn("h-6 w-6 text-primary", iconClassName)} />
      <span className="text-xl font-bold tracking-tight text-foreground">
        HOFE Radio Monroe
      </span>
    </div>
  );
}
