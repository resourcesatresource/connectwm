import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  PlusSignIcon,
  RefreshIcon,
} from "@hugeicons/core-free-icons";

import { HugeiconsIcon } from "@hugeicons/react";

import { Link } from "react-router-dom";
import Header from "../components/layout/Header";
import DashboardCard from "../components/DashboardCard";
import DashboardStats from "../components/DashboardStats";
import { filterAndSortLinks, iconUpdatePayload } from "../utils/dashboardLinks";
import ShareProfileCard from "../components/ShareProfileCard";
import AddLinkDrawer from "../components/AddLinkDrawer";
import EditLinkDrawer from "../components/EditLinkDrawer";

import { useAuth } from "../context/AuthContext";
import { useProfile } from "../context/ProfileContext";
import { API } from "../configs";
import { Connection, CustomerDetails } from "../types";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../components/ui/alert-dialog";

import { Card, CardContent } from "../components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../components/ui/empty";
import { Skeleton } from "../components/ui/skeleton";

const Dashboard: React.FC = () => {
  const { token } = useAuth();
  const { userProfile: user } = useProfile();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [bio, setBio] = useState("");
  const [sortBy, setSortBy] = useState("original");
  const [search, setSearch] = useState("");
  const [reordering, setReordering] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [linkToDelete, setLinkToDelete] = useState<string | null>(null);
  const [connectionToEdit, setConnectionToEdit] = useState<Connection | null>(
    null,
  );

  const fetchDashboardData = useCallback(async () => {
    if (!user?._id) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API.BE.CUSTOMERS}/${user._id}`);

      if (!response.ok) {
        throw new Error("Unable to load your links. Please try again later.");
      }

      const data: CustomerDetails[] = await response.json();
      const customerDetails = data?.[0] ?? null;

      setConnections(customerDetails?.connections || []);
      setBio(customerDetails?.bio || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [user?._id]);

  const handleIconChange = async (connectionId: string, iconName: string) => {
    const connection = connections.find((item) => item._id === connectionId);
    if (!token || !connection) return;
    try {
      const response = await fetch(
        `${API.BE.CUSTOMERS}/connections/${connectionId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-auth-token": token,
          },
          body: JSON.stringify(iconUpdatePayload(connection, iconName)),
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to update icon.");
      }

      await fetchDashboardData();
      toast.success("Icon updated!");
    } catch (err) {
      toast.error("Failed to update icon", {
        description:
          err instanceof Error ? err.message : "Something went wrong.",
      });
    }
  };

  const moveLink = async (index: number, direction: number) => {
    if (!token || reordering) return;
    const next = [...connections];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setReordering(true);
    try {
      const response = await fetch(`${API.BE.CUSTOMERS}/connections/order`, { method: "PATCH", headers: { "Content-Type": "application/json", "x-auth-token": token }, body: JSON.stringify({ connectionIds: next.map((item) => item._id) }) });
      if (!response.ok) throw new Error("Unable to reorder links. Refresh and try again.");
      const updated: CustomerDetails = await response.json();
      setConnections(updated.connections);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to reorder links."); }
    finally { setReordering(false); }
  };

  const handleDeleteClick = (id: string) => {
    setLinkToDelete(id);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!linkToDelete || !token) return;

    try {
      const response = await fetch(
        `${API.BE.CUSTOMERS}/connections/${linkToDelete}`,
        {
          method: "DELETE",
          headers: {
            "x-auth-token": token,
          },
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to delete link.");
      }

      toast.success("Link deleted successfully", {
        description: "The connection has been removed from your profile.",
      });
      fetchDashboardData();
    } catch (err) {
      toast.error("Error deleting link", {
        description:
          err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setLinkToDelete(null);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user?._id, fetchDashboardData]);

  const displayedConnections = useMemo(() => {
    return filterAndSortLinks(connections, search, sortBy);
  }, [connections, search, sortBy]);
  const missingProfile = user ? [!user.username && "username", !user.profileImage && "profile image", !bio.trim() && "bio"].filter(Boolean) : [];
  const missingDescriptions = connections.filter((connection) => !connection.description?.trim()).length;

  return (
    <main className="relative min-h-screen overflow-hidden bg-background px-4 py-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-80 bg-[radial-gradient(circle_at_top,_hsl(var(--primary)/0.16),_transparent_62%)]" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8">
        <Header />

        <div className="flex flex-col gap-8">
          {/* Analytics Section */}
          <div className="flex flex-col gap-6">
            {isLoading ? (
              <>
                <Skeleton className="h-28 w-full rounded-3xl" />
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-32 rounded-3xl" />
                  ))}
                </div>
              </>
            ) : connections.length > 0 && user ? (
              <>
                <ShareProfileCard
                  customerId={user._id}
                  username={user.username}
                  name={user.name}
                  bio={bio}
                  profileImage={user.profileImage}
                />
                <DashboardStats connections={connections} />
              </>
            ) : null}
          </div>

          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  {user?.name
                    ? `${user.name}'s Dashboard`
                    : "Management Dashboard"}
                </h1>
                <Badge variant="secondary" className="rounded-full px-3">
                  {user?.role === "superUser" ? "Super user" : user?.role === "admin" ? "Admin" : user?.role === "user" ? "User" : "Access not verified"}
                </Badge>
              </div>
              <p className="text-muted-foreground">
                Manage your shareable links and digital presence.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                className="rounded-full shadow-sm"
                onClick={fetchDashboardData}
                disabled={isLoading}
              >
                <HugeiconsIcon
                  icon={RefreshIcon}
                  size={18}
                  strokeWidth={1.8}
                  className={isLoading ? "animate-spin" : ""}
                />
              </Button>
              <Button
                className="rounded-2xl shadow-lg shadow-primary/20"
                onClick={() => setIsAddDrawerOpen(true)}
              >
                <HugeiconsIcon
                  icon={PlusSignIcon}
                  data-icon="inline-start"
                  size={18}
                  strokeWidth={2}
                />
                Add New Link
              </Button>
            </div>
          </header>

          {!isLoading && !error && user && (missingProfile.length > 0 || missingDescriptions > 0) && (
            <Card className="border-border/70 bg-card/80"><CardContent className="space-y-2 p-5">
              <h2 className="font-semibold">Complete your profile</h2>
              {missingProfile.length > 0 && <p className="text-sm text-muted-foreground">Add a {missingProfile.join(", ")} to help visitors get to know you. <Link className="text-primary underline" to="/my-profile">Edit your profile</Link></p>}
              {missingDescriptions > 0 && <p className="text-sm text-muted-foreground">{missingDescriptions} {missingDescriptions === 1 ? "link could" : "links could"} use a description. Use Edit on a link to add one.</p>}
            </CardContent></Card>
          )}
          {!isLoading && !error && connections.length > 0 && <div className="flex flex-wrap gap-4">
            <div><label htmlFor="link-search" className="mb-1 block text-sm font-medium">Search links</label><input id="link-search" type="search" className="h-10 rounded-md border border-input bg-background px-3" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, URL or description" /></div>
            <div><label htmlFor="link-sort" className="mb-1 block text-sm font-medium">Sort links</label><select id="link-sort" className="h-10 rounded-md border border-input bg-background px-3" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="original">Original order</option><option value="name">Name</option><option value="created">Recently added</option><option value="updated">Recently updated</option></select></div>
          </div>}
          <section className="flex-1">
            {isLoading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <Card
                    key={i}
                    className="overflow-hidden border-border/70 bg-card/80"
                  >
                    <CardContent className="flex flex-col gap-5 p-6">
                      <Skeleton className="h-14 w-14 rounded-2xl" />
                      <div className="flex flex-col gap-3">
                        <Skeleton className="h-6 w-1/2 rounded-full" />
                        <Skeleton className="h-4 w-3/4 rounded-full" />
                      </div>
                      <Skeleton className="h-20 rounded-2xl" />
                      <div className="grid grid-cols-2 gap-3">
                        <Skeleton className="h-10 rounded-2xl" />
                        <Skeleton className="h-10 rounded-2xl" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : error ? (
              <Alert
                variant="destructive"
                className="rounded-3xl border-destructive/50 bg-destructive/5"
              >
                <AlertTitle className="text-lg">Connection Error</AlertTitle>
                <AlertDescription className="mt-2 text-base">
                  <p>{error}</p>
                  <Button
                    variant="outline"
                    className="mt-4 rounded-2xl border-destructive/20 hover:bg-destructive/10"
                    onClick={fetchDashboardData}
                  >
                    Retry Connection
                  </Button>
                </AlertDescription>
              </Alert>
            ) : connections.length > 0 && displayedConnections.length === 0 ? (
              <p role="status">No links match your search.</p>
            ) : connections.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {displayedConnections.map((connection) => (
                  <div key={connection._id}>
                  {sortBy === "original" && !search.trim() && <div className="flex gap-2 mb-2"><Button variant="outline" size="sm" disabled={reordering || connections[0]._id === connection._id} onClick={() => moveLink(connections.findIndex((item) => item._id === connection._id), -1)} aria-label={`Move ${connection.name} up`}>Move up</Button><Button variant="outline" size="sm" disabled={reordering || connections[connections.length - 1]._id === connection._id} onClick={() => moveLink(connections.findIndex((item) => item._id === connection._id), 1)} aria-label={`Move ${connection.name} down`}>Move down</Button></div>}
                  <DashboardCard
                    platform={{
                      name: connection.name,
                      username: connection.description,
                      url: connection.url,
                      iconName: connection.iconName,
                      createdAt: connection.createdAt,
                      updatedAt: connection.updatedAt,
                    }}
                    onEdit={() => setConnectionToEdit(connection)}
                    onDelete={() => handleDeleteClick(connection._id)}
                    onIconChange={(iconName) =>
                      handleIconChange(connection._id, iconName)
                    }
                  />
                  </div>
                ))}
              </div>
            ) : (
              <Empty className="rounded-[2.5rem] border-border/80 bg-card/50 py-16">
                <EmptyHeader>
                  <EmptyMedia
                    variant="icon"
                    className="size-20 bg-primary/10 text-primary"
                  >
                    <HugeiconsIcon
                      icon={PlusSignIcon}
                      size={32}
                      strokeWidth={1.5}
                    />
                  </EmptyMedia>
                  <EmptyTitle className="text-2xl">
                    No links added yet
                  </EmptyTitle>
                  <EmptyDescription className="max-w-xs text-center text-base">
                    Start building your presence by adding your first important
                    link here.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button
                    size="lg"
                    className="rounded-2xl px-8 shadow-xl shadow-primary/20"
                    onClick={() => setIsAddDrawerOpen(true)}
                  >
                    Add My First Link
                  </Button>
                </EmptyContent>
              </Empty>
            )}
          </section>
        </div>
      </div>

      <AddLinkDrawer
        isOpen={isAddDrawerOpen}
        onClose={() => setIsAddDrawerOpen(false)}
        onSuccess={fetchDashboardData}
      />

      <EditLinkDrawer
        connection={connectionToEdit}
        onClose={() => setConnectionToEdit(null)}
        onSuccess={() => { fetchDashboardData(); }}
      />

      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent className="rounded-3xl border-border/70 p-6">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl">
              Are you absolutely sure?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base text-muted-foreground">
              This action cannot be undone. This will permanently delete your
              link and remove it from your public profile.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6 gap-3">
            <AlertDialogCancel className="h-11 rounded-2xl border-border/70 text-base">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="h-11 rounded-2xl bg-destructive text-base font-semibold text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Link
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
};

export default Dashboard;
