import { useEffect, useRef, useState } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import {
  UserIcon,
  Link01Icon,
  RefreshIcon,
  Share01Icon,
  DashboardSpeed01Icon,
  EyeIcon,
  Search01Icon,
  Home01Icon,
  ArrowLeft01Icon,
} from "@hugeicons/core-free-icons";



import { HugeiconsIcon } from "@hugeicons/react";

import { profileIdentifier, profilePath } from "../utils/profileUrl";
import { buildProfileSharePayload, formatProfileTitle } from "../utils/shareMeta";
import { toast } from "sonner";
import CardList from "../components/CardList";
import Header from "../components/layout/Header";
import { API } from "../configs";
import { Connection, CustomerDetails } from "../types";
import { useAuth } from "../context/AuthContext";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../components/ui/empty";
import { Skeleton } from "../components/ui/skeleton";

function Profile() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const requestId = useRef(0);
  const fallbackCustomerId = "679c9f686c20cfe813435e8b";

  const { customerId: paramId } = useParams<{ customerId: string }>();
  const [connectionList, setConnectionList] = useState<Connection[]>([]);
  const [customer, setCustomer] = useState<CustomerDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestedId = paramId || fallbackCustomerId;

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (!element) return;

    const offset = 100; // Offset for header and spacing
    const bodyRect = document.body.getBoundingClientRect().top;
    const elementRect = element.getBoundingClientRect().top;
    const elementPosition = elementRect - bodyRect;
    const offsetPosition = elementPosition - offset;

    window.scrollTo({
      top: offsetPosition,
      behavior: "smooth",
    });
  };


  const fetchConnections = async (id: string) => {
    const currentRequest = ++requestId.current;
    setIsLoading(true);
    setIsNotFound(false);
    setErrorMessage(null);

    try {
      const response = await fetch(`${API.BE.CUSTOMERS}/${encodeURIComponent(id)}`);

      if (response.status === 404) {
        if (currentRequest !== requestId.current) return;
        setCustomer(null);
        setConnectionList([]);
        setIsNotFound(true);
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load this profile right now.");
      }

      const data: CustomerDetails[] = await response.json();
      const customerDetails = data?.[0] ?? null;

      if (currentRequest !== requestId.current) return;
      if (!customerDetails) {
        setCustomer(null);
        setConnectionList([]);
        setIsNotFound(true);
        return;
      }
      const username = customerDetails?.userId?.username;
      const userId = customerDetails?.userId?._id;
      if (userId && profileIdentifier(userId, username) !== id) {
        navigate(`${profilePath(userId, username)}${location.search}${location.hash}`, { replace: true });
      }
      setCustomer(customerDetails);
      setConnectionList(customerDetails?.connections ?? []);
    } catch (error) {
      if (currentRequest !== requestId.current) return;
      setCustomer(null);
      setConnectionList([]);
      setIsNotFound(false);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while loading this profile."
      );
    } finally {
      if (currentRequest === requestId.current) setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchConnections(paramId || fallbackCustomerId);
    return () => {
      // Invalidate requests still pending when the profile changes or unmounts.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      requestId.current++;
    };
    // Fetch when the requested profile changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramId]);

  useEffect(() => {
    if (isNotFound) {
      document.title = "Profile Not Found | ConnectWM";
      return () => {
        document.title = "ConnectWM | Connect With Me";
      };
    }
    if (!customer) return;
    document.title = formatProfileTitle(customer.name, customer.bio);
    return () => {
      document.title = "ConnectWM | Connect With Me";
    };
  }, [customer, isNotFound]);

  if (!isLoading && isNotFound) {
    return (
      <main className="relative min-h-screen overflow-hidden bg-background px-4 py-6 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,_hsl(var(--primary)/0.16),_transparent_65%)]" />
          <div className="absolute inset-x-0 bottom-0 h-80 bg-[radial-gradient(circle_at_bottom,_hsl(var(--accent)/0.2),_transparent_70%)]" />
        </div>

        <div className="relative mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-7xl flex-col gap-6">
          <Header />

          <div className="flex flex-1 items-center justify-center py-8">
            <Card className="w-full max-w-xl overflow-hidden border-border/70 bg-card/85 shadow-xl backdrop-blur">
              <CardContent className="p-6 sm:p-10">
                <Empty className="gap-6 p-0 md:p-0">
                  <EmptyHeader className="max-w-md gap-3">
                    <EmptyMedia
                      variant="icon"
                      className="size-16 rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20 [&_svg:not([class*='size-'])]:size-8"
                    >
                      <HugeiconsIcon icon={Search01Icon} strokeWidth={1.8} />
                    </EmptyMedia>
                    <Badge
                      variant="outline"
                      className="rounded-full border-border/70 bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground"
                    >
                      404 · Profile unavailable
                    </Badge>
                    <EmptyTitle className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                      Profile not found
                    </EmptyTitle>
                    <EmptyDescription className="text-sm leading-6 sm:text-base">
                      We couldn&apos;t find a ConnectWM profile for{" "}
                      <span className="break-all font-medium text-foreground">
                        {requestedId}
                      </span>
                      . Check the username or link and try again.
                    </EmptyDescription>
                  </EmptyHeader>

                  <EmptyContent className="flex-col gap-3 sm:flex-row sm:justify-center">
                    {isAuthenticated ? (
                      <Button asChild className="h-11 w-full rounded-2xl px-6 sm:w-auto">
                        <Link to="/dashboard">
                          <HugeiconsIcon
                            icon={DashboardSpeed01Icon}
                            data-icon="inline-start"
                            size={18}
                            strokeWidth={1.8}
                          />
                          Go to Dashboard
                        </Link>
                      </Button>
                    ) : (
                      <Button asChild className="h-11 w-full rounded-2xl px-6 sm:w-auto">
                        <Link to="/register">Create My Profile</Link>
                      </Button>
                    )}
                    <Button
                      asChild
                      variant="outline"
                      className="h-11 w-full rounded-2xl border-border/70 px-6 sm:w-auto"
                    >
                      <Link to="/">
                        <HugeiconsIcon
                          icon={Home01Icon}
                          data-icon="inline-start"
                          size={18}
                          strokeWidth={1.8}
                        />
                        Back to Home
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-11 w-full rounded-2xl px-4 text-muted-foreground hover:text-foreground sm:w-auto"
                      onClick={() => navigate(-1)}
                    >
                      <HugeiconsIcon
                        icon={ArrowLeft01Icon}
                        data-icon="inline-start"
                        size={18}
                        strokeWidth={1.8}
                      />
                      Go Back
                    </Button>
                  </EmptyContent>
                </Empty>
              </CardContent>
            </Card>
          </div>

          <footer className="mt-auto flex flex-col items-center justify-center gap-2 border-t border-border/40 pt-8 text-center">
            <p className="text-xs text-muted-foreground/70">
              Create your own professional digital presence in seconds.
            </p>
          </footer>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-background px-4 py-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,_hsl(var(--primary)/0.18),_transparent_65%)]" />
        <div className="absolute inset-x-0 bottom-0 h-80 bg-[radial-gradient(circle_at_bottom,_hsl(var(--accent)/0.22),_transparent_70%)]" />
      </div>
      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-6 pb-28">
        {isAuthenticated && (
          <div className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 shadow-sm sm:px-6">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <HugeiconsIcon 
                icon={user?._id === customer?.userId?._id ? EyeIcon : DashboardSpeed01Icon} 
                size={16} 
                strokeWidth={2} 
              />
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2">
              <p className="text-sm font-medium text-foreground">
                <span className="font-bold text-primary">
                  {user?._id === customer?.userId?._id ? "Public View:" : "Authenticated:"}
                </span>{" "}
                {user?._id === customer?.userId?._id 
                  ? "This is how others see your profile." 
                  : `Viewing ${customer?.name || "this"} profile.`}
              </p>
              <Link 
                to="/dashboard" 
                className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                Go to My Dashboard
              </Link>
            </div>
          </div>
        )}
        
        <Card
          id="profile-overview"
          className="overflow-hidden border-border/70 bg-card/80"
        >
          <div className="relative aspect-[3/1] min-h-[120px] max-h-64 w-full overflow-hidden bg-muted/40">
            {isLoading ? (
              <Skeleton className="h-full w-full rounded-none" />
            ) : customer?.userId?.profileHeader ? (
              <img
                src={customer.userId.profileHeader}
                alt={`${customer?.name || "Profile"} header`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="h-full w-full bg-[radial-gradient(circle_at_top_left,_hsl(var(--primary)/0.22),_transparent_58%),radial-gradient(circle_at_bottom_right,_hsl(var(--accent)/0.45),_transparent_65%)]"
              />
            )}
          </div>

          <CardContent className="flex flex-col gap-5 px-6 pb-6 pt-0 md:px-8 md:pb-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="relative z-10 -mt-14 w-fit sm:-mt-20">
                <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,_hsl(var(--primary)),_transparent_70%)] opacity-20 blur-3xl animate-pulse" />
                <Avatar className="relative h-28 w-28 overflow-hidden rounded-full border-4 border-card shadow-2xl ring-1 ring-border/50 sm:h-36 sm:w-36 md:h-40 md:w-40">
                  <AvatarImage src={customer?.userId?.profileImage} alt={customer?.name} className="object-cover" />
                  <AvatarFallback className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-primary via-primary/80 to-accent text-4xl font-bold text-primary-foreground shadow-inner sm:text-5xl">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_white/20,_transparent_40%)]" />
                    {isLoading ? (
                      <div className="flex h-full w-full items-center justify-center">
                        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-foreground/20 border-t-primary-foreground" />
                      </div>
                    ) : (
                      (customer?.name || "Connect").slice(0, 1).toUpperCase()
                    )}
                  </AvatarFallback>
                </Avatar>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:pb-2">
                <Badge className="rounded-full px-4 py-1.5">Digital profile</Badge>
                <Badge
                  variant="outline"
                  className="rounded-full border-border/70 bg-background/70 px-4 py-1.5"
                >
                  {isLoading
                    ? "Loading links"
                    : `${connectionList.length} ${
                        connectionList.length === 1 ? "link" : "links"
                      }`}
                </Badge>
                {(() => {
                  if (!customer?.createdAt) return null;
                  const joinedDate = new Date(customer.createdAt);
                  if (Number.isNaN(joinedDate.getTime())) return null;
                  return (
                    <Badge
                      variant="outline"
                      className="rounded-full border-border/70 bg-background/70 px-4 py-1.5"
                    >
                      Joined{" "}
                      {joinedDate.toLocaleDateString(undefined, {
                        month: "short",
                        year: "numeric",
                        timeZone: "UTC",
                      })}
                    </Badge>
                  );
                })()}
              </div>
            </div>

            <CardHeader className="flex flex-col gap-2 p-0">
              <div className="flex flex-col gap-1">
                <CardTitle className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl md:text-5xl">
                  {isLoading ? "Loading profile..." : customer?.name || "Connect profile"}
                </CardTitle>
                {!isLoading && customer?.userId?.username && (
                  <p className="text-sm font-medium text-muted-foreground sm:text-base">
                    @{customer.userId.username}
                  </p>
                )}
              </div>
              <CardDescription className="max-w-2xl whitespace-pre-wrap text-base leading-7 sm:text-lg">
                {errorMessage
                  ? "The profile could not be loaded. You can retry the request below."
                  : customer?.bio || ""}
              </CardDescription>
            </CardHeader>
          </CardContent>
        </Card>

        <section id="social-links" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                Social links
              </h2>
              <p className="text-sm text-muted-foreground sm:text-base">
                Everything this creator wants you to reach, gathered in one place.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <Card
                  key={`loading-${index}`}
                  className="overflow-hidden border-border/70 bg-card/75"
                >
                  <CardContent className="flex flex-col gap-5 p-6">
                    <Skeleton className="h-14 w-14 rounded-2xl" />
                    <div className="flex flex-col gap-3">
                      <Skeleton className="h-6 rounded-full" />
                      <Skeleton className="h-4 w-3/4 rounded-full" />
                    </div>
                    <Skeleton className="h-20 rounded-2xl" />
                    <Skeleton className="h-11 rounded-2xl" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : errorMessage ? (
            <Alert variant="destructive" className="rounded-3xl">
              <AlertTitle>Unable to load social links</AlertTitle>
              <AlertDescription className="flex flex-col gap-4 sm:text-base">
                <p>{errorMessage}</p>
                <Button
                  type="button"
                  variant="outline"
                  className="w-fit rounded-2xl"
                  onClick={() => fetchConnections(paramId || fallbackCustomerId)}
                >
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          ) : connectionList.length ? (
            <CardList list={connectionList} />
          ) : (
            <Empty className="rounded-3xl border-border/80 bg-card/70">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <HugeiconsIcon icon={Link01Icon} strokeWidth={1.8} />
                </EmptyMedia>
                <EmptyTitle>No connections yet</EmptyTitle>
                <EmptyDescription>
                  No connections are available for this profile yet.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-2xl"
                  onClick={() => fetchConnections(paramId || fallbackCustomerId)}
                >
                  Refresh profile
                </Button>
              </EmptyContent>
            </Empty>
          )}
        </section>

        <footer className="mt-8 flex flex-col items-center justify-center gap-4 border-t border-border/40 pt-12 text-center">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Powered by</span>
            <Link to="/" className="flex items-center gap-2 font-bold text-foreground transition-all hover:text-primary">
              <Avatar className="size-6 rounded-lg">
                <AvatarImage
                  src={`${process.env.PUBLIC_URL}/icons/favicon.jpg`}
                  alt="ConnectWM logo"
                />
                <AvatarFallback className="rounded-lg bg-primary text-[8px] text-primary-foreground">
                  CW
                </AvatarFallback>
              </Avatar>
              ConnectWM
            </Link>
          </div>
          <p className="max-w-xs text-[11px] leading-relaxed text-muted-foreground/60">
            Create your own professional digital presence in seconds. One link for everything that matters.
          </p>
          {!isAuthenticated && (
            <Button asChild variant="outline" size="sm" className="mt-2 rounded-full border-border/70 text-xs text-muted-foreground hover:bg-primary/5 hover:text-primary transition-all">
              <Link to="/register">Create My Profile</Link>
            </Button>
          )}
        </footer>
      </div>

      {/* Floating bottom tab bar */}
      <nav className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
        <div className="flex items-center gap-1 rounded-full border border-border/60 bg-background/90 px-2 py-2 shadow-xl backdrop-blur-md">
          <button
            onClick={() => scrollToSection("profile-overview")}
            className="flex flex-col items-center gap-0.5 rounded-full px-5 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <HugeiconsIcon icon={UserIcon} size={18} strokeWidth={1.8} />
            <span className="text-[10px] font-medium">Profile</span>
          </button>
          <button
            onClick={() => scrollToSection("social-links")}
            className="flex flex-col items-center gap-0.5 rounded-full px-5 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <HugeiconsIcon icon={Link01Icon} size={18} strokeWidth={1.8} />
            <span className="text-[10px] font-medium">Links</span>
          </button>
          <button
            onClick={() => fetchConnections(paramId || fallbackCustomerId)}
            className="flex flex-col items-center gap-0.5 rounded-full px-5 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <HugeiconsIcon icon={RefreshIcon} size={18} strokeWidth={1.8} />
            <span className="text-[10px] font-medium">Refresh</span>
          </button>
          <button
            onClick={async () => {
              const canonicalUserId = customer?.userId?._id;
              const url = canonicalUserId
                ? `${window.location.origin}${profilePath(canonicalUserId, customer?.userId?.username)}`
                : window.location.href;
              if (navigator.share) {
                try {
                  await navigator.share(
                    buildProfileSharePayload({
                      name: customer?.name,
                      bio: customer?.bio,
                      url,
                    }),
                  );
                } catch (err) {
                  if ((err as Error).name !== "AbortError") {
                    toast.error("Sharing failed");
                  }
                }
              } else {
                try {
                  await navigator.clipboard.writeText(url);
                  toast.success("Link copied to clipboard!");
                } catch {
                  toast.error("Failed to copy link");
                }
              }
            }}
            className="flex flex-col items-center gap-0.5 rounded-full px-5 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <HugeiconsIcon icon={Share01Icon} size={18} strokeWidth={1.8} />
            <span className="text-[10px] font-medium">Share</span>
          </button>
        </div>
      </nav>
    </main>
  );
}

export default Profile;
