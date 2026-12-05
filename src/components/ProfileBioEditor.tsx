import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { API } from "../configs";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

export default function ProfileBioEditor({ userId }: { userId: string }) {
  const { token } = useAuth();
  const [bio, setBio] = useState("");
  const [savedBio, setSavedBio] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    fetch(`${API.BE.CUSTOMERS}/${userId}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Unable to load bio");
        return response.json();
      })
      .then((data) => {
        if (!data[0]) throw new Error("Profile not found");
        setBio(data[0].bio || "");
        setSavedBio(data[0].bio || "");
      })
      .catch((err) => { if (err.name !== "AbortError") setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [userId]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      const response = await fetch(`${API.BE.CUSTOMERS}/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-auth-token": token },
        body: JSON.stringify({ bio }),
      });
      if (!response.ok) throw new Error("Unable to save your bio.");
      setSavedBio(bio);
      toast.success("Bio updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to save your bio.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="border-border/60 bg-card/60 shadow-sm">
      <CardHeader><CardTitle>Public bio</CardTitle></CardHeader>
      <CardContent>
        {error ? <p role="alert">Unable to load your bio. Please refresh the page and try again.</p> : (
          <form onSubmit={save} className="flex flex-col gap-3">
            <label htmlFor="profile-bio" className="text-sm text-muted-foreground">Tell visitors a little about yourself.</label>
            <textarea id="profile-bio" value={bio} onChange={(event) => setBio(event.target.value)} maxLength={500} rows={4} disabled={loading || saving} className="w-full rounded-2xl border border-border/70 bg-muted/30 p-3 text-base text-foreground" />
            <span className="text-xs text-muted-foreground">{bio.length}/500</span>
            <Button type="submit" disabled={loading || saving || bio === savedBio} className="self-start">{saving ? "Saving..." : "Save bio"}</Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
