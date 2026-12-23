"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { APP_CONFIG } from "@/config/app";
import type { BusinessTag, WeeklyHours } from "@/domain/types";
import { businessDraftSchema } from "@/domain/schemas";
import { createPresetHours } from "@/lib/hours";
import { repos } from "@/data";
import { useCategories, useCreateBusiness, useSession } from "@/hooks/use-queries";
import { useActiveLocation, useUiStore } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Avatar, Button, Card, Chip, Stepper, Switch } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/feedback";
import { IconCheck, IconCurrentLocation } from "@tabler/icons-react";
import { HoursEditor } from "@/components/shared/HoursEditor";
import { ImageUploader, type UploadedImageItem } from "@/components/shared/ImageUploader";
import { AvatarUploader } from "@/components/shared/AvatarUploader";

const DRAFT_KEY = "taawun_biz_draft_v1";
const ALL_TAGS: BusinessTag[] = ["Muslim-owned", "Halal", "Home visit", "Free estimate"];

export default function AddBusinessPage() {
  const router = useRouter();
  const { locality, lat, lng } = useActiveLocation();
  const { data: session } = useSession();
  const { data: categories } = useCategories();
  const createBusiness = useCreateBusiness();
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const pushToast = useUiStore((s) => s.pushToast);

  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsappSame, setWhatsappSame] = useState(true);
  const [whatsapp, setWhatsapp] = useState("");
  const [showPhone, setShowPhone] = useState(true);
  const [showWhatsapp, setShowWhatsapp] = useState(true);
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [instagram, setInstagram] = useState("");
  const [addressText, setAddressText] = useState("");
  const [landmark, setLandmark] = useState("");
  const [selectedLoc, setSelectedLoc] = useState(locality.name);
  const [pinLat, setPinLat] = useState(lat);
  const [pinLng, setPinLng] = useState(lng);
  const [gpsSaved, setGpsSaved] = useState(false);
  const [locating, setLocating] = useState(false);
  const [hours, setHours] = useState<WeeklyHours>(createPresetHours("mon_sat_9_8"));
  const [logoUrl, setLogoUrl] = useState("");
  const [photos, setPhotos] = useState<UploadedImageItem[]>([]);
  const [languages, setLanguages] = useState<string[]>(["English", "Hindi"]);
  const [tags, setTags] = useState<BusinessTag[]>([]);
  const [dupWarning, setDupWarning] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Restore autosaved draft lazily inside initial state helper
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(DRAFT_KEY);
        if (!raw) return;
        const d = JSON.parse(raw);
        if (d.name) setName(d.name);
        if (Array.isArray(d.categoryIds)) setCategoryIds(d.categoryIds);
        if (d.description) setDescription(d.description);
        if (d.phone) setPhone(d.phone);
        if (d.addressText) setAddressText(d.addressText);
        if (d.selectedLoc) setSelectedLoc(d.selectedLoc);
      } catch {
        // ignore corrupted draft
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  // Autosave draft
  useEffect(() => {
    try {
      window.localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ name, categoryIds, description, phone, addressText, selectedLoc }),
      );
    } catch {
      // ignore
    }
  }, [name, categoryIds, description, phone, addressText, selectedLoc]);

  useEffect(() => {
    if (step !== 6 || !name.trim()) return;
    repos.business.checkDuplicateNearby(name, pinLat, pinLng).then((dup) => {
      setDupWarning(dup ? `A similar listing (${dup.name}) exists within 100 m.` : null);
    });
  }, [step, name, pinLat, pinLng]);

  const handleSubmit = async (asDraft = false) => {
    setErrorMsg(null);
    if (!session) {
      setAuthSheetOpen(true);
      return;
    }
    const parsed = businessDraftSchema.safeParse({
      name,
      categoryIds,
      description,
      phone,
      whatsappSameAsPhone: whatsappSame,
      whatsapp,
      showPhone,
      showWhatsapp,
      email,
      website,
      googleMapsUrl,
      instagram,
      addressText,
      landmark,
      locality: selectedLoc,
      city: APP_CONFIG.defaultCity,
      lat: pinLat,
      lng: pinLng,
      hours,
      languages,
      tags,
      logoUrl: logoUrl || undefined,
      photos,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Please check the required fields.");
      return;
    }
    try {
      const created = await createBusiness.mutateAsync({
        ownerId: session.userId,
        input: parsed.data,
        asDraft,
      });
      window.localStorage.removeItem(DRAFT_KEY);
      pushToast(
        asDraft
          ? "Draft saved"
          : created.status === "live"
            ? "Listing published!"
            : "Submitted for moderator review",
        "success",
      );
      router.push("/me/businesses");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save listing.");
    }
  };

  return (
    <div className="min-h-dvh pb-24">
      <TopBar title="Add a business" subtitle="Draft saves automatically" backHref="/explore" />

      <div className="space-y-5 p-4">
        <Stepper currentStep={step} totalSteps={6} />

        {step === 1 ? (
          <Card className="space-y-4 p-4">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">Basics</h2>
            <div>
              <label htmlFor="biz-name" className="mb-1 block text-[14px] font-medium text-[var(--ink)]">
                Business name *
              </label>
              <input
                id="biz-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Noor Plumbing Services"
                className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
              />
            </div>
            <div>
              <span className="mb-2 block text-[14px] font-medium text-[var(--ink)]">
                Categories (up to 3) *
              </span>
              <div className="flex flex-wrap gap-2">
                {(categories ?? []).map((cat) => {
                  const active = categoryIds.includes(cat.id);
                  return (
                    <Chip
                      key={cat.id}
                      selected={active}
                      onClick={() =>
                        setCategoryIds((prev) =>
                          active
                            ? prev.filter((id) => id !== cat.id)
                            : prev.length < 3
                              ? [...prev, cat.id]
                              : prev,
                        )
                      }
                    >
                      {cat.name}
                    </Chip>
                  );
                })}
              </div>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-[14px]">
                <label htmlFor="biz-desc" className="font-medium text-[var(--ink)]">
                  Short description *
                </label>
                <span className="text-[12px] text-[var(--ink-2)]">{description.length}/300</span>
              </div>
              <textarea
                id="biz-desc"
                rows={4}
                maxLength={300}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What do you offer, and which areas do you serve?"
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-[15px]"
              />
            </div>
          </Card>
        ) : null}

        {step === 2 ? (
          <Card className="space-y-4 p-4">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">Contact</h2>
            <div>
              <label htmlFor="biz-phone" className="mb-1 block text-[14px] font-medium text-[var(--ink)]">
                Mobile number *
              </label>
              <input
                id="biz-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98200 12345"
                className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
              />
            </div>
            <Switch label="WhatsApp same as phone" checked={whatsappSame} onChange={setWhatsappSame} />
            {!whatsappSame ? (
              <input
                type="tel"
                inputMode="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="WhatsApp number"
                className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
              />
            ) : null}
            <div className="space-y-2 border-t border-[var(--border)] pt-3">
              <p className="text-[13px] font-medium text-[var(--ink-2)]">Buttons shown on your card (at least one)</p>
              <Switch label="Show Call button" checked={showPhone} onChange={setShowPhone} />
              <Switch label="Show WhatsApp button" checked={showWhatsapp} onChange={setShowWhatsapp} />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (optional)"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
            />
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="Website (optional)"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
            />
            <div>
              <label htmlFor="biz-gmaps" className="mb-1 block text-[13px] font-medium text-[var(--ink)]">
                Google Business Profile / Maps link <span className="font-normal text-[var(--ink-2)]">(optional — helps verify faster)</span>
              </label>
              <input
                id="biz-gmaps"
                type="url"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                placeholder="https://maps.app.goo.gl/..."
                className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
              />
            </div>
            <input
              type="text"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="Instagram handle (optional)"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
            />
          </Card>
        ) : null}

        {step === 3 ? (
          <Card className="space-y-4 p-4">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">Location</h2>
            <p className="text-[13px] text-[var(--ink-2)]">
              Enter your area, address, and landmark — just like JustDial. No need to drag a map pin.
            </p>
            <select
              aria-label="Locality"
              value={selectedLoc}
              onChange={(e) => {
                const chosen = APP_CONFIG.localities.find((l) => l.name === e.target.value);
                setSelectedLoc(e.target.value);
                if (chosen && !gpsSaved) {
                  setPinLat(chosen.lat);
                  setPinLng(chosen.lng);
                }
              }}
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[15px]"
            >
              {APP_CONFIG.localities.map((l) => (
                <option key={l.id} value={l.name}>
                  {l.name}
                </option>
              ))}
            </select>
            <input
              value={addressText}
              onChange={(e) => setAddressText(e.target.value)}
              placeholder="Shop / building / street address *"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
            />
            <input
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Nearby landmark (optional)"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
            />
            <Button
              type="button"
              variant={gpsSaved ? "subtle" : "secondary"}
              fullWidth
              disabled={locating}
              onClick={() => {
                if (typeof navigator === "undefined" || !navigator.geolocation) {
                  pushToast("GPS not available — your chosen locality will be used.", "info");
                  return;
                }
                setLocating(true);
                navigator.geolocation.getCurrentPosition(
                  (pos) => {
                    setPinLat(pos.coords.latitude);
                    setPinLng(pos.coords.longitude);
                    setGpsSaved(true);
                    setLocating(false);
                    pushToast("Exact GPS location saved for nearby search", "success");
                  },
                  () => {
                    setLocating(false);
                    pushToast("Could not get GPS — your chosen locality will be used.", "info");
                  },
                  { enableHighAccuracy: true, timeout: 8000 },
                );
              }}
            >
              {gpsSaved ? (
                <>
                  <IconCheck size={18} stroke={2} />
                  GPS location saved
                </>
              ) : (
                <>
                  <IconCurrentLocation size={18} stroke={1.8} />
                  {locating ? "Getting location…" : "Use my current GPS location (optional)"}
                </>
              )}
            </Button>
          </Card>
        ) : null}

        {step === 4 ? (
          <Card className="space-y-3 p-4">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">Hours</h2>
            <HoursEditor value={hours} onChange={setHours} />
          </Card>
        ) : null}

        {step === 5 ? (
          <Card className="space-y-5 p-4">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">Logo, photos & tags</h2>
            <AvatarUploader
              name={name || "B"}
              value={logoUrl}
              onChange={setLogoUrl}
              label="Business logo (optional)"
              hint="Square logo shown on cards and your listing header"
              shape="rounded"
              tint="powder"
            />
            <ImageUploader images={photos} onChange={setPhotos} maxCount={3} />
            <div>
              <p className="mb-2 text-[14px] font-medium text-[var(--ink)]">Languages spoken</p>
              <div className="flex flex-wrap gap-2">
                {APP_CONFIG.spokenLanguages.map((lang) => {
                  const active = languages.includes(lang);
                  return (
                    <Chip
                      key={lang}
                      selected={active}
                      onClick={() =>
                        setLanguages((prev) =>
                          active ? prev.filter((l) => l !== lang) : [...prev, lang],
                        )
                      }
                    >
                      {lang}
                    </Chip>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="mb-1 text-[14px] font-medium text-[var(--ink)]">Tags (self-declared)</p>
              <p className="mb-2 text-[12px] text-[var(--ink-2)]">
                The Halal tag displays as self-declared unless a moderator verifies a certificate.
              </p>
              <div className="flex flex-wrap gap-2">
                {ALL_TAGS.map((tag) => {
                  const active = tags.includes(tag);
                  return (
                    <Chip
                      key={tag}
                      selected={active}
                      onClick={() =>
                        setTags((prev) =>
                          active ? prev.filter((t) => t !== tag) : [...prev, tag],
                        )
                      }
                    >
                      {tag}
                    </Chip>
                  );
                })}
              </div>
            </div>
          </Card>
        ) : null}

        {step === 6 ? (
          <div className="space-y-4">
            <Card className="space-y-3 p-4">
              <h2 className="text-[18px] font-semibold text-[var(--ink)]">Review & submit</h2>
              <p className="text-[13px] text-[var(--ink-2)]">Preview of how neighbours will see your listing:</p>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--page)] p-3.5">
                <div className="flex items-start gap-3">
                  <Avatar
                    name={name || "New Business"}
                    src={logoUrl || photos[0]?.url || undefined}
                    tint="powder"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[var(--ink)]">{name || "Untitled Business"}</div>
                    <div className="text-[13px] text-[var(--ink-2)]">{selectedLoc} · {phone || "No phone"}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {tags.map((t) => (
                        <Badge key={t} variant="neutral">
                          {t === "Halal" ? "Halal (self-declared)" : t}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-[13px] text-[var(--ink-2)]">{description}</p>
              </div>
              {dupWarning ? (
                <div className="rounded-xl bg-[var(--urgent-bg)] p-3 text-[13px] text-[var(--urgent-ink)]">
                  {dupWarning}
                </div>
              ) : null}
            </Card>
          </div>
        ) : null}

        {errorMsg ? (
          <p role="alert" className="rounded-xl bg-[var(--danger-bg)] p-3 text-[13px] text-[var(--danger)]">
            {errorMsg}
          </p>
        ) : null}

        <div className="flex gap-2">
          {step > 1 ? (
            <Button variant="secondary" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          ) : null}
          {step < 6 ? (
            <Button fullWidth onClick={() => setStep(step + 1)}>
              Next
            </Button>
          ) : (
            <div className="flex flex-1 gap-2">
              <Button variant="secondary" onClick={() => handleSubmit(true)} disabled={createBusiness.isPending}>
                Save draft
              </Button>
              <Button fullWidth onClick={() => handleSubmit(false)} disabled={createBusiness.isPending}>
                {createBusiness.isPending ? "Submitting…" : "Submit for review"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
