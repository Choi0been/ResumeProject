import { useProfile } from "./store";
import { createApp } from "vue";
import { createPinia } from "pinia";
import { createRouter, createWebHashHistory } from "vue-router";
import "pretendard/dist/web/static/pretendard.css";
import "./style.css";
import App from "./App.vue";
const router = createRouter({
  history: createWebHashHistory(),
  routes: ["/", "/letter", "/portfolio", "/login"].map((path) => ({
    path,
    component: App,
  })),
});
router.beforeEach((to) =>
  !useProfile().logged && to.path != "/login" ? "/login" : true,
);
createApp({ render: () => h(RouterView) })
  .use(createPinia())
  .use(router)
  .mount("#app");
import { h } from "vue";
import { RouterView } from "vue-router";
