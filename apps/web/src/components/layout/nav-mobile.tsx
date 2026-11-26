import { BrickWall, Home, Mountain, RouteIcon, Trophy } from "lucide-react"
import { useLocation } from "react-router-dom"
import NavMobileSection from "./nav-mobile-section";


const navSections = [
  {
    route: "/home",
    label: "Home",
    icon: Home
  },
  {
    route: "/climb",
    label: "Climb",
    icon: Mountain
  },
  {
    route: "/boards",
    label: "Boards",
    icon: BrickWall
  },
  {
    route: "/routes",
    label: "Routes",
    icon: RouteIcon
  },
  {
    route: "/log",
    label: "Log",
    icon: Trophy
  }
]

const NavMobile = () => {
  const route = useLocation();
  const currentPage = route.pathname;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 border-t bg-background flex items-center justify-around z-50 pb-safe">
      {navSections.map(section => {
        return (
          <NavMobileSection
            key={section.route}
            route={section.route}
            label={section.label}
            icon={section.icon}
            isActive={currentPage === section.route}
          />
        )
      })}
    </nav>
  )
}

export default NavMobile
