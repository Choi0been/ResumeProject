import { defineStore } from "pinia";
import { emptyProfile } from "./model";
const key = (localStorage.demoKey ||= crypto.randomUUID());
const profileKey = "aljaldak.profile." + key;
export async function request(path, data) {
  const res = await fetch("/api/" + path, {
    method: data ? (path === "draft" ? "POST" : "PUT") : "GET",
    headers: { "Content-Type": "application/json", "X-Demo": key },
    body: JSON.stringify(data),
    signal: data ? undefined : AbortSignal.timeout(5000),
  });
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => null))?.error ||
        "저장 실패. 서버 연결을 확인해 주세요.",
    );
  return res.json();
}
export const useProfile = defineStore("profile", {
  state: () => ({
    logged: localStorage.logout !== "1",
    data: null,
    browserOnly: false,
  }),
  actions: {
    async loadProfile() {
      if (this.data) return;
      try {
        this.data = (await request("profile")) ?? structuredClone(emptyProfile);
      } catch {
        this.browserOnly = true;
        this.data = structuredClone(emptyProfile);
        const saved = localStorage.getItem(profileKey);
        if (saved) this.data = JSON.parse(saved);
      }
    },
    async saveProfile(data) {
      if (this.browserOnly) {
        localStorage.setItem(profileKey, JSON.stringify(data));
        this.data = data;
      } else {
        this.data = await request("profile", data);
      }
    },
  },
});
