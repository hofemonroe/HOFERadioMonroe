
"use client";

import Link from "next/link";
import { Menu, UserCircle, LogOut, ShieldCheck, CalendarCog, Radio, Send, Award, MapPin, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import type { User } from "firebase/auth";

const ADMIN_EMAIL = "admin@hofe.radio";
const SUPER_ADMIN_EMAIL = "hofemonroe@gmail.com";

const DynamicLogo = () => {
  const { user } = useAuth();

  if (user?.email === SUPER_ADMIN_EMAIL && user.photoURL) {
    return (
       <div className="flex items-center gap-2">
        <Avatar className="h-7 w-7">
          <AvatarImage src={user.photoURL} alt="App Logo" />
          <AvatarFallback><Radio/></AvatarFallback>
        </Avatar>
        <span className="text-xl font-bold tracking-tight text-foreground">
          HOFEMonroeRadio
        </span>
      </div>
    )
  }

  return <Logo />;
}

// Standalone UserMenu component
const UserMenu = ({ user, loading, handleLogout, isAdmin }: { user: User | null; loading: boolean; handleLogout: () => void; isAdmin: boolean; }) => {
    if (loading) return null;

    if (!user) {
        return (
            <div className="flex items-center gap-2">
                <Button variant="ghost" asChild><Link href="/login">Log In</Link></Button>
                <Button asChild><Link href="/signup">Sign Up</Link></Button>
            </div>
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                        <AvatarImage src={user.photoURL || undefined} alt={user.displayName || "User"} className="object-cover object-top" />
                        <AvatarFallback><UserCircle className="w-6 h-6" /></AvatarFallback>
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
                {isAdmin && (
                    <>
                        <DropdownMenuLabel>Admin</DropdownMenuLabel>
                        <DropdownMenuItem asChild>
                            <Link href="/upload"><ShieldCheck className="mr-2 h-4 w-4" /><span>Song Upload</span></Link>
                        </DropdownMenuItem>
                         <DropdownMenuItem asChild>
                            <Link href="/admin/dj-drops"><UploadCloud className="mr-2 h-4 w-4" /><span>DJ Drops</span></Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link href="/admin/artist"><Award className="mr-2 h-4 w-4" /><span>Manage Artist</span></Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link href="/admin/events"><CalendarCog className="mr-2 h-4 w-4" /><span>Manage Events</span></Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link href="/admin/player"><Radio className="mr-2 h-4 w-4" /><span>Player Control</span></Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link href="/admin/notifications"><Send className="mr-2 h-4 w-4" /><span>Notifications</span></Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                    </>
                )}
                <DropdownMenuItem asChild><Link href="/profile"><UserCircle className="mr-2 h-4 w-4" /><span>My Profile</span></Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

// Standalone MobileNav component
const MobileNav = ({ user, handleLogout, isAdmin }: { user: User | null; handleLogout: () => void; isAdmin: boolean; }) => (
    <Sheet>
        <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="md:hidden">
                <Menu className="h-4 w-4" />
                <span className="sr-only">Open menu</span>
            </Button>
        </SheetTrigger>
        <SheetContent side="right">
            <SheetHeader>
                <DynamicLogo />
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <SheetDescription className="sr-only">Navigate to different sections of the application.</SheetDescription>
            </SheetHeader>
            <div className="flex flex-col h-full">
                <nav className="flex flex-col gap-4 text-lg font-medium mt-8 flex-1">
                    <Link href="/" className="transition-colors hover:text-foreground">Home (Monroe)</Link>
                    <Link href="/atlanta" className="transition-colors hover:text-foreground">Atlanta</Link>
                    <Link href="/events" className="transition-colors hover:text-foreground">Events</Link>
                    <Link href="/clients" className="transition-colors hover:text-foreground">Submit Song</Link>
                    <Link href="/profile" className="transition-colors hover:text-foreground">My Profile</Link>
                    {isAdmin && (
                        <>
                            <DropdownMenuSeparator />
                            <Link href="/upload" className="transition-colors hover:text-foreground">Admin Upload</Link>
                            <Link href="/admin/dj-drops" className="transition-colors hover:text-foreground">DJ Drops</Link>
                            <Link href="/admin/artist" className="transition-colors hover:text-foreground">Manage Artist</Link>
                            <Link href="/admin/events" className="transition-colors hover:text-foreground">Manage Events</Link>
                            <Link href="/admin/player" className="transition-colors hover:text-foreground">Player Control</Link>
                            <Link href="/admin/notifications" className="transition-colors hover:text-foreground">Notifications</Link>
                        </>
                    )}
                </nav>
                <div className="mt-auto pb-4">
                    {user ? (
                        <Button onClick={handleLogout} variant="ghost" className="w-full justify-start text-lg"><LogOut className="mr-2 h-5 w-5"/> Logout</Button>
                    ) : (
                        <div className="flex flex-col gap-2">
                            <Button asChild><Link href="/login">Log In</Link></Button>
                            <Button variant="secondary" asChild><Link href="/signup">Sign Up</Link></Button>
                        </div>
                    )}
                </div>
            </div>
        </SheetContent>
    </Sheet>
);

// Main Header component
export default function Header() {
  const { user, signOut, loading, isAdmin } = useAuth();

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center">
        <div className="flex-1 flex items-center">
            <DynamicLogo />
            <nav className="hidden md:flex items-center gap-4 text-sm font-medium text-muted-foreground ml-6">
                <Link href="/" className="transition-colors hover:text-foreground text-primary">Home (Monroe)</Link>
                <Link href="/atlanta" className="transition-colors hover:text-foreground">Atlanta</Link>
                <Link href="/events" className="transition-colors hover:text-foreground">Events</Link>
                <Link href="/clients" className="transition-colors hover:text-foreground">Submit Song</Link>
            </nav>
        </div>
        
        <div className="flex items-center justify-end">
            <div className="hidden md:flex">
                <UserMenu user={user} loading={loading} handleLogout={handleLogout} isAdmin={isAdmin} />
            </div>
            <div className="md:hidden">
                <MobileNav user={user} handleLogout={handleLogout} isAdmin={isAdmin} />
            </div>
        </div>
      </div>
    </header>
  );
}
