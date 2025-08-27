
"use client";

import Link from "next/link";
import { Menu, UserCircle, LogOut, UploadCloud, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { useAuth } from "@/hooks/use-auth";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

const ADMIN_EMAIL = "admin@hofe.radio";

export default function Header() {
  const { user, signOut } = useAuth();

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  const MobileNav = () => (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className="md:hidden">
          <Menu className="h-4 w-4" />
          <span className="sr-only">Open menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle><VisuallyHidden>Navigation Menu</VisuallyHidden></SheetTitle>
          <SheetDescription><VisuallyHidden>Navigate to different sections of the application.</VisuallyHidden></SheetDescription>
        </SheetHeader>
        <nav className="flex flex-col gap-4 text-lg font-medium mt-8">
          <Link href="/" className="transition-colors hover:text-foreground">Home</Link>
          <Link href="#" className="transition-colors hover:text-foreground text-muted-foreground">Browse</Link>
          <Link href="#" className="transition-colors hover:text-foreground text-muted-foreground">For Clients</Link>
          {user && (
              <>
                <DropdownMenuSeparator />
                <Link href="/profile" className="transition-colors hover:text-foreground">Profile</Link>
                {user.email === ADMIN_EMAIL && (
                  <Link href="/upload" className="transition-colors hover:text-foreground">Admin Upload</Link>
                )}
                <button onClick={handleLogout} className="text-left transition-colors hover:text-foreground">Logout</button>
              </>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );

  const UserMenu = () => {
    if (!user) {
      return (
        <div className="flex items-center gap-2">
          <Button variant="ghost" asChild>
            <Link href="/login">Log In</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">Sign Up</Link>
          </Button>
        </div>
      );
    }
  
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Avatar className="h-8 w-8">
              {user.photoURL ? (
                <AvatarImage src={user.photoURL} alt={user.displayName || "User"} />
              ) : (
                <AvatarFallback>
                  <UserCircle className="w-6 h-6" />
                </AvatarFallback>
              )}
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user.displayName || "User"}</p>
              <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/profile">
              <UserCircle className="mr-2 h-4 w-4" />
              <span>Profile</span>
            </Link>
          </DropdownMenuItem>
          {user.email === ADMIN_EMAIL && (
            <DropdownMenuItem asChild>
              <Link href="/upload">
                  <ShieldCheck className="mr-2 h-4 w-4" />
                  <span>Admin Upload</span>
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };
  

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center justify-between">
        <Logo />
        <div className="flex items-center gap-4">
          <nav className="hidden md:flex items-center gap-4 text-sm font-medium text-muted-foreground">
            <Link href="/" className="transition-colors hover:text-foreground text-primary">Home</Link>
            <Link href="#" className="transition-colors hover:text-foreground">Browse</Link>
            <Link href="#" className="transition-colors hover:text-foreground">For Clients</Link>
          </nav>
          
          <div className="hidden md:flex">
            <UserMenu />
          </div>
          
          <div className="md:hidden">
            <MobileNav />
          </div>
        </div>
      </div>
    </header>
  );
}
