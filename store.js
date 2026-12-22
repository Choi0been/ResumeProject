import { defineStore } from "pinia";
const key = (localStorage.demoKey ||= crypto.randomUUID());
export async function request(path, data) {
  const res = await fetch("/api/" + path, {
    method: data ? (path === "draft" ? "POST" : "PUT") : "GET",
    headers: { "Content-Type": "application/json", "X-Demo": key },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw Error();
  return res.json();
}
export const useProfile = defineStore("profile", {
  state: () => ({ logged: localStorage.logout !== "1", data: null }),
});
