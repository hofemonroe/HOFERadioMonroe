
"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";
import { Menu, LogOut, User, Upload, Shield } from "lucide-react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { useAuth } from "@/hooks/use-auth";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"


export default function Header() {
  const { user, loading, signOut } = useAuth();
  const isAdmin = user?.email === 'admin@hofe.radio';

  const renderUserMenu = () => {
    if (loading) {
      return null;
    }

    if (!user) {
      return (
          <div className="flex items-center gap-2">
            <Link href="/admin/login" passHref>
                <Button variant="ghost" size="sm">
                    Admin
                </Button>
            </Link>
            <Link href="/login" passHref>
              <Button variant="outline">
                Login
              </Button>
            </Link>
          </div>
      );
    }
    
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Avatar className="h-9 w-9">
              <AvatarImage src={user.photoURL ?? "https://picsum.photos/100/100"} data-ai-hint="profile picture" alt="User Avatar" />
              <AvatarFallback>{user.email?.[0].toUpperCase() ?? 'U'}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">
                {user.displayName || user.email}
              </p>
              <p className="text-xs leading-none text-muted-foreground">
                {user.email}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/profile">
              <User className="mr-2 h-4 w-4" />
              <span>Profile</span>
            </Link>
          </DropdownMenuItem>
           {isAdmin && (
            <DropdownMenuItem asChild>
              <Link href="/upload">
                <Upload className="mr-2 h-4 w-4" />
                <span>Upload Music</span>
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={signOut}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center justify-between">
        <Logo />
        <div className="flex items-center gap-4">
          <nav className="hidden md:flex items-center gap-4 text-sm font-medium text-muted-foreground">
            <Link href="/" className="transition-colors hover:text-foreground">Home</Link>
            <a href="#" className="transition-colors hover:text-foreground">Browse</a>
            <a href="#" className="transition-colors hover:text-foreground">For Clients</a>
            {isAdmin && 
                <Link href="/upload" className="transition-colors hover:text-foreground font-semibold text-primary flex items-center gap-1">
                    <Shield className="w-4 h-4"/> Admin Upload
                </Link>
            }
          </nav>
          
          {renderUserMenu()}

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
                <Link href="/" className="transition-colors hover:text-foreground">Home</Link>
                <a href="#" className="transition-colors hover:text-foreground">Browse</a>
                <a href="#" className="transition-colors hover:text-foreground">For Clients</a>
                {isAdmin && 
                    <Link href="/upload" className="transition-colors hover:text-foreground text-primary">
                        Admin Upload
                    </Link>
                }
                 {!user && (
                    <Link href="/admin/login" className="transition-colors hover:text-foreground text-primary">
                        Admin Login
                    </Link>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

    
