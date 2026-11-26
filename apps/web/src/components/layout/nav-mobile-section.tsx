import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

interface NavMobileSectionProps {
  route: string;
  label: string;
  icon: LucideIcon;
  isActive: boolean;
}
const NavMobileSection = ({ route, label, icon: Icon, isActive }: NavMobileSectionProps) => {
  return (
    <Link to={route} className={cn(
      "flex flex-col items-center p-2 hover:text-primary transition-colors",
      isActive ? "text-primary font-semibold" : "text-muted-foreground"
    )}>
      <Icon className="size-4" />
      <span className="text-[10px] mt-1">{label}</span>
    </Link>
  );
}

export default NavMobileSection;
