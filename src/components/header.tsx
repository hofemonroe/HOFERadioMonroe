import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";
import { Menu } from "lucide-react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center justify-between">
        <Logo />
        <div className="flex items-center gap-4">
          <nav className="hidden md:flex items-center gap-4 text-sm font-medium text-muted-foreground">
            <a href="/" className="transition-colors hover:text-foreground">Home</a>
            <a href="#" className="transition-colors hover:text-foreground">Browse</a>
            <a href="#" className="transition-colors hover:text-foreground">For Clients</a>
            <a href="/admin" className="transition-colors hover:text-foreground">Admin</a>
          </nav>
          <Avatar>
            <AvatarImage src="https://picsum.photos/100/100" data-ai-hint="profile picture" alt="User Avatar" />
            <AvatarFallback>HF</AvatarFallback>
          </Avatar>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="md:hidden">
                <Menu className="h-4 w-4" />
                <span className="sr-only">Open menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>
                  <VisuallyHidden>Navigation Menu</VisuallyHidden>
                </SheetTitle>
                <SheetDescription>
                  <VisuallyHidden>Navigate to different sections of the application.</VisuallyHidden>
                </SheetDescription>
              </SheetHeader>
              <nav className="flex flex-col gap-4 text-lg font-medium mt-8">
                <a href="/" className="transition-colors hover:text-foreground">Home</a>
                <a href="#" className="transition-colors hover:text-foreground">Browse</a>
                <a href="#" className="transition-colors hover:text-foreground">For Clients</a>
                <a href="/admin" className="transition-colors hover:text-foreground">Admin</a>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
