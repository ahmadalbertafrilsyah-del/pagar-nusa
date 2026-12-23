"use client";

import { useEffect, useState } from "react";
import { DEFAULT_SETTINGS } from "./defaults";
import { getFormFields, getSiteSettings } from "./data";
import { isFirebaseConfigured } from "./firebase";
import { DEFAULT_STRUKTUR, getStrukturPengurus } from "./pengurus";
import type { FormField, SiteSettings, StrukturPengurus } from "./types";

let settingsCache: SiteSettings | null = null;
let fieldsCache: FormField[] | null = null;
let strukturCache: StrukturPengurus | null = null;

export function clearConfigCache() {
  settingsCache = null;
  fieldsCache = null;
  strukturCache = null;
}

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings | null>(
    settingsCache ?? (isFirebaseConfigured ? null : DEFAULT_SETTINGS),
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (settingsCache || !isFirebaseConfigured) return;
    let active = true;
    getSiteSettings()
      .then((s) => {
        settingsCache = s;
        if (active) setSettings(s);
      })
      .catch((e) => {
        if (!active) return;
        setError((e as Error).message);
        setSettings(DEFAULT_SETTINGS);
      });
    return () => {
      active = false;
    };
  }, []);

  return { settings, error };
}

export function useFormFields() {
  const [fields, setFields] = useState<FormField[] | null>(fieldsCache);
  const [error, setError] = useState<string | null>(
    isFirebaseConfigured ? null : "Firebase belum dikonfigurasi.",
  );

  useEffect(() => {
    if (fieldsCache || !isFirebaseConfigured) return;
    let active = true;
    getFormFields()
      .then((f) => {
        fieldsCache = f;
        if (active) setFields(f);
      })
      .catch((e) => active && setError((e as Error).message));
    return () => {
      active = false;
    };
  }, []);

  return { fields, error };
}

export function useStrukturPengurus() {
  const [struktur, setStruktur] = useState<StrukturPengurus | null>(
    strukturCache ?? (isFirebaseConfigured ? null : DEFAULT_STRUKTUR),
  );

  useEffect(() => {
    if (strukturCache || !isFirebaseConfigured) return;
    let active = true;
    getStrukturPengurus()
      .then((st) => {
        strukturCache = st;
        if (active) setStruktur(st);
      })
      .catch(() => {
        if (active) setStruktur(DEFAULT_STRUKTUR);
      });
    return () => {
      active = false;
    };
  }, []);

  return struktur;
}
