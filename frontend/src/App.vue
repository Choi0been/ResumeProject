<script setup>
import { ref, computed, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  GraduationCap,
  Trophy,
  Award,
  Languages,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  Plus,
  Pencil,
  Trash2,
  School,
  Landmark,
  ChevronDown,
  ChevronUp,
  Eye,
  X,
  Download,
  Lightbulb,
  Sparkles,
  RotateCcw,
  Send,
  UserRound,
  FilePenLine,
  FolderOpen,
} from "lucide-vue-next";
import Bird from "./Bird.vue";
import { useProfile, request } from "./store";
import {
  groups,
  fields,
  emptyLetter,
  historyTabs,
  employmentTypes,
  employmentIndex,
} from "./model";
import { download } from "./pdf";
const store = useProfile(),
  route = useRoute(),
  router = useRouter();
const d = computed(() => store.data),
  page = computed(() => route.path);
const nav = ["/", "/letter", "/portfolio"],
  titles = ["이력 관리", "자기소개서", "포트폴리오"],
  icons = [
    GraduationCap,
    Trophy,
    Award,
    Languages,
    BookOpen,
    BriefcaseBusiness,
    Building2,
  ];
const tab = ref(0),
  menu = ref(false),
  modal = ref(""),
  msg = ref(""),
  busy = ref(false),
  index = ref(-1),
  row = ref([]),
  high = ref(false);
const g = computed(() => (page.value === "/portfolio" ? 5 : tab.value));
const isEmployment = computed(() => g.value === employmentIndex);
const working = ref(false);
const labels = computed(() =>
  !g.value && high.value ? ["학교명"] : fields[g.value],
);
const progress = computed(() =>
  Math.round(
    (historyTabs.filter((i) => d.value.rows[i].length).length * 100) /
      historyTabs.length,
  ),
);
let timer;
function toast(t) {
  msg.value = t;
  clearTimeout(timer);
  timer = setTimeout(() => (msg.value = ""), 3200);
}
onMounted(() => store.loadProfile());
async function logout() {
  menu.value = false;
  try {
    await store.logout();
  } catch {
    window.alert(
      "이 탭에서 로그아웃했습니다. 서버 세션 종료는 확인되지 않았습니다.",
    );
  }
  await router.replace("/login");
}
function edit(i = -1) {
  index.value = i;
  row.value =
    i < 0
      ? Array.from({ length: fields[g.value].length }, () => "")
      : [...d.value.rows[g.value][i]];
  working.value = isEmployment.value && row.value[3] === "근무 중";
  if (working.value) row.value[3] = "";
  high.value = row.value.length === 1;
  if (!g.value) {
    row.value[6] ||= "N";
    row.value[7] ||= "4.5";
    row.value[8] ||= "4.5";
  }
  modal.value = "edit";
}
const feedback = ref([]),
  revisionIndex = ref(null),
  letterError = ref(""),
  pending = ref("");
function adjustLimit(item, direction) {
  item.limit = Math.max(
    1,
    Math.min(10000, Math.trunc(item.limit) + direction * 50),
  );
}
async function save(action, target) {
  if (busy.value) return;
  if (
    action === "resetLetter" &&
    !window.confirm(
      "공고 정보와 모든 문항, 답변, 피드백을 삭제할까요? 등록한 이력은 유지됩니다.",
    )
  )
    return;
  letterError.value = "";
  revisionIndex.value = action === "revise" ? target : null;
  pending.value =
    action === "draft"
      ? "초안 작성 중…"
      : action === "revise"
        ? "문항 " + (target + 1) + " 수정 중…"
        : "";
  busy.value = true;
  try {
    const data = JSON.parse(JSON.stringify(d.value)),
      list = data.rows[g.value];
    if (action === "resetLetter") {
      Object.assign(data, emptyLetter());
    } else if (action === "name") {
      data.name = row.value[0].trim();
      if (!data.name) return toast("이름을 입력해 주세요.");
    } else if (action === "edit") {
      let r = row.value
        .slice(0, labels.value.length)
        .map((x) => String(x).trim());
      if (isEmployment.value && working.value) r[3] = "근무 중";
      if (r.includes("")) return toast("내용을 모두 입력해 주세요.");
      if (g.value >= 4 && !working.value && r[2] > r[3])
        return toast("종료일은 시작일보다 빠를 수 없습니다.");
      if (!g.value && !high.value) {
        for (let j = 2; j <= 5; j++) r[j] = Number(r[j]).toFixed(j < 4 ? 2 : 1);
        if (+r[5] > +r[4]) return toast("전공 이수학점을 확인해 주세요.");
        r.push(row.value[7], row.value[8]);
      }
      if (index.value < 0) list.push(r);
      else list[index.value] = r;
    } else if (action === "delete") list.splice(index.value, 1);
    else if (action === "draft" || action === "revise") {
      const revise = action === "revise";
      const item = data.questions[target];
      const message = feedback.value[target]?.trim();
      const selected = revise ? [item] : data.questions;
      const { company, jobTitle, jobDescription } = data;
      if (
        ![company, jobTitle, jobDescription].every((value) => value?.trim())
      ) {
        letterError.value = "기업명, 직무명, 직무 내용을 모두 입력해 주세요.";
        return;
      }
      for (const [i, question] of selected.entries()) {
        if (!revise)
          pending.value = `초안 작성 중 (${i + 1}/${selected.length})`;
        const answers = await request("draft", {
          company,
          jobTitle,
          jobDescription,

          url: data.url,
          questions: [{ q: question.q, limit: question.limit }],
          revision: revise
            ? {
                answer: item.answer,
                feedback: message,
                history: (item.chat || [])
                  .map((turn) => turn.feedback)
                  .slice(-6),
              }
            : undefined,
        });
        const answer = answers?.[0];
        if (
          !Array.isArray(answers) ||
          typeof answer !== "string" ||
          !answer.trim()
        )
          throw Error("초안 생성 결과가 비어 있습니다. 다시 시도해 주세요.");
        Object.assign(question, {
          answer,
          generated: true,
          chat: revise
            ? [...(question.chat || []), { feedback: message, answer }]
            : [],
        });
      }
      pending.value = "저장 중…";
    }
    await store.saveProfile(data);
    if (action === "revise") feedback.value[target] = "";
    if (action === "draft" || action === "resetLetter") feedback.value = [];
    if (action === "resetLetter") {
      toast("자기소개서 내용을 초기화했습니다.");
      return;
    }
    modal.value = "";
    toast(
      action === "draft"
        ? "새 초안을 작성했습니다."
        : action === "delete"
          ? "삭제했습니다."
          : "저장했습니다.",
    );
  } catch (error) {
    if (pending.value) letterError.value = error.message;
    else
      toast(
        store.browserOnly
          ? "브라우저 저장 공간과 권한을 확인해 주세요."
          : "저장 실패. 서버 연결을 확인해 주세요.",
      );
  } finally {
    pending.value = "";
    busy.value = false;
  }
}
function format(r, k) {
  return !g.value && k === 6 ? (r[k] === "Y" ? "편입" : "일반") : r[k];
}
const lines = computed(() => {
  const result = [
    [
      "title",
      d.value.name + "님의 " + (page.value === "/" ? "이력서" : "포트폴리오"),
    ],
  ];
  for (const n of page.value === "/"
    ? [0, employmentIndex, 1, 2, 3, 4, 5]
    : [5, employmentIndex, 4, 1, 2, 3, 0]) {
    const list = d.value.rows[n];
    if (!list.length) continue;
    result.push(["section", groups[n]]);
    for (const r of list) {
      result.push([
        "bold",
        r[0] + (!n ? (r.length === 1 ? " · 고등학교" : " · 대학교") : ""),
      ]);
      if (r.length > 1)
        fields[n]
          .slice(1)
          .forEach((f, i) =>
            result.push([
              "text",
              f +
                "   " +
                r[i + 1] +
                (!n && [1, 2].includes(i) ? " / " + r[i + 6] : ""),
            ]),
          );
    }
  }
  return result;
});
async function exportPdf() {
  busy.value = true;
  try {
    await download(lines.value);
  } catch {
    toast("PDF 생성에 실패했습니다.");
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <header>
    <div class="wrap bar">
      <RouterLink class="brand" to="/"><Bird />알잘닭</RouterLink>
      <nav v-if="store.logged">
        <RouterLink v-for="(path, i) in nav" :to="path"
          ><component :is="[UserRound, FilePenLine, FolderOpen][i]" />{{
            titles[i]
          }}</RouterLink
        >
      </nav>
      <div class="account" v-if="store.logged && d">
        <button @click="menu = !menu">
          <span class="avatar">{{ d.name[0] }}</span>{{
            d.name
          }}
          님<ChevronDown />
        </button>
        <div class="pop" v-if="menu">
          <button
            @click="
              row = [d.name];
              modal = 'name';
              menu = false;
            "
          >
            이름 변경</button
          ><button v-if="!store.browserOnly" :disabled="busy" @click="logout()">
            로그아웃
          </button>
        </div>
      </div>
    </div>
  </header>
  <main class="wrap" v-if="d">
    <div class="heading">
      <div>
        <h1>
          {{ ["내 이력 관리", "자기소개서", "포트폴리오"][nav.indexOf(page)] }}
        </h1>
        <p>
          {{
            [
              "나의 이력을 등록하고 한곳에서 관리해 보세요.",
              "저장한 이력을 바탕으로 문항별 초안을 만들어 보세요.",
              "경험을 추가하면 저장된 이력과 함께 포트폴리오에 반영됩니다.",
            ][nav.indexOf(page)]
          }}
        </p>
        <p class="note" v-if="store.browserOnly">
          이력은 이 브라우저에만 저장됩니다. 사이트 데이터를 삭제하면 이력도
          사라집니다.
        </p>
      </div>
      <button class="outline" v-if="page === '/'" @click="modal = 'preview'">
        <Eye />이력서 미리보기
      </button>
      <button
        v-if="page === '/letter'"
        type="button"
        class="outline"
        :disabled="busy"
        @click="save('resetLetter')"
      >
        <RotateCcw />내용 초기화
      </button>
      <button
        class="primary"
        v-if="page === '/portfolio'"
        :disabled="busy"
        @click="exportPdf"
      >
        <Download />PDF 다운로드
      </button>
    </div>
    <!-- 이전 답변의 글자 수 검사가 새 초안 생성을 차단하지 않도록 분리합니다. -->
    <form v-if="page === '/letter'" id="answer-editor" @submit.prevent></form>
    <form
      class="panel letter"
      v-if="page === '/letter'"
      @submit.prevent="save('draft')"
    >
      <p class="note">
        <Sparkles />채용 공고 정보와 문항별 관련 이력을 AI에 전달합니다. 수정할
        때는 현재 답변과 피드백도 함께 보냅니다.
      </p>
      <fieldset :disabled="busy">
        <div class="inputs">
          <label
            >기업명<input
              required
              v-model.trim="d.company"
              placeholder="지원하는 기업명"
          /></label>
          <label
            >직무명<input
              required
              v-model.trim="d.jobTitle"
              placeholder="예) 프론트엔드 개발자"
          /></label>
        </div>
        <label
          >직무 내용<textarea
            required
            rows="5"
            v-model.trim="d.jobDescription"
            placeholder="공고에 기재된 주요 업무, 자격 요건, 우대 사항 등을 입력해 주세요."
          ></textarea>
        </label>
        <label
          >기업 인재상 링크 (선택)<input
            type="url"
            pattern="https?://.+"
            placeholder="https://company.com/talent"
            v-model="d.url"
        /></label>
        <article v-for="(item, i) in d.questions">
          <div class="flex">
            <h3>문항 {{ i + 1 }}</h3>
            <button
              type="button"
              aria-label="문항 삭제"
              v-if="d.questions.length > 1"
              @click="
                d.questions.splice(i, 1);
                feedback.splice(i, 1);
              "
            >
              <Trash2 />
            </button>
          </div>
          <label
            >질문<textarea
              required
              v-model="item.q"
              placeholder="지원 동기를 작성해 주세요."
            ></textarea>
          </label>
          <label :for="'limit-' + i">제한 분량 (자)</label>
          <div class="limit-input">
            <input
              :id="'limit-' + i"
              required
              type="number"
              min="1"
              max="10000"
              v-model="item.limit"
              @keydown.up.prevent="adjustLimit(item, 1)"
              @keydown.down.prevent="adjustLimit(item, -1)"
            />
            <div>
              <button
                type="button"
                aria-label="50자 늘리기"
                @click="adjustLimit(item, 1)"
              >
                <ChevronUp />
              </button>
              <button
                type="button"
                aria-label="50자 줄이기"
                @click="adjustLimit(item, -1)"
              >
                <ChevronDown />
              </button>
            </div>
          </div>
          <label v-if="item.generated || item.answer"
            >답변 · {{ item.answer.length }} / {{ item.limit }}자<textarea
              form="answer-editor"
              rows="6"
              :maxlength="item.limit"
              v-model="item.answer"
              @input="item.generated = true"
            ></textarea>
          </label>
          <section class="feedback" v-if="item.generated || item.answer">
            <strong><Sparkles />AI와 답변 다듬기</strong>
            <div role="log" :aria-label="'문항 ' + (i + 1) + ' 수정 대화'">
              <template v-for="(turn, j) in item.chat" :key="j">
                <p class="mine">{{ turn.feedback }}</p>
                <p>{{ turn.answer }}</p>
              </template>
            </div>
            <div class="compose">
              <textarea
                rows="2"
                :aria-label="'문항 ' + (i + 1) + ' 피드백'"
                placeholder="예) 팀에서 제가 맡은 역할을 더 강조해 주세요."
                v-model="feedback[i]"
              ></textarea>
              <button
                type="button"
                class="primary"
                :disabled="!feedback[i]?.trim()"
                @click="save('revise', i)"
              >
                <Send />{{
                  pending && revisionIndex === i ? "수정 중…" : "수정 요청"
                }}
              </button>
            </div>
            <p v-if="letterError && revisionIndex === i" role="alert">
              {{ letterError }}
            </p>
          </section>
        </article>
        <div class="actions">
          <button
            type="button"
            class="outline"
            @click="d.questions.push({ q: '', limit: 500, answer: '' })"
          >
            <Plus />문항 추가</button
          ><button
            type="button"
            class="outline"
            :disabled="
              busy || d.questions.some((q) => q.answer.length > q.limit)
            "
            @click="save('letter')"
          >
            저장</button
          ><button type="submit" class="primary" :disabled="busy">
            <Sparkles />{{
              pending ||
              (d.questions.some((q) => q.generated || q.answer)
                ? "초안 다시 쓰기"
                : "초안 생성")
            }}
          </button>
        </div>
      </fieldset>
      <p v-if="letterError && revisionIndex === null" role="alert">
        {{ letterError }}
      </p>
    </form>
    <div v-else class="grid" :class="{ portfolio: g === 5 }">
      <aside v-if="g !== 5">
        <div class="progress">
          <strong>이력 완성도</strong><b>{{ progress }}<small>%</small></b
          ><Bird study />
          <div class="track">
            <div :style="{ width: progress + '%' }"></div>
          </div>
        </div>
        <div class="panel tabs">
          <button
            v-for="i in historyTabs"
            :key="i"
            :class="{ active: tab === i }"
            @click="tab = i"
          >
            <component :is="icons[i]" />{{ groups[i]
            }}<span>{{ d.rows[i].length }}</span>
          </button>
        </div>
      </aside>
      <section class="panel">
        <div class="flex">
          <h2>
            <component :is="icons[g]" />{{ groups[g]
            }}<small>{{ d.rows[g].length }}</small>
          </h2>
          <button class="primary" @click="edit()">
            <Plus />{{ groups[g] }} 추가
          </button>
        </div>
        <article v-for="(r, i) in d.rows[g]">
          <div class="flex">
            <div class="identity">
              <div class="tile" :class="{ green: r.length === 1 }">
                <component
                  :is="g ? icons[g] : r.length === 1 ? School : Landmark"
                />
              </div>
              <div>
                <span
                  class="badge"
                  :class="{ green: r.length === 1 }"
                  v-if="!g"
                  >{{ r.length === 1 ? "고등학교" : "대학교" }}</span
                >
                <h3>{{ r[0] }}</h3>
              </div>
            </div>
            <div class="tools">
              <button aria-label="수정" title="수정" @click="edit(i)">
                <Pencil /></button
              ><button
                aria-label="삭제"
                title="삭제"
                @click="
                  index = i;
                  modal = 'delete';
                "
              >
                <Trash2 />
              </button>
            </div>
          </div>
          <dl v-if="r.length > 1">
            <div
              v-for="(f, k) in fields[g].slice(1)"
              :class="{ wide: f.includes('내용') || f.includes('성과') }"
            >
              <dt>{{ f }}</dt>
              <dd>
                {{ format(r, k + 1)
                }}<small v-if="!g && [1, 2].includes(k)">
                  / {{ r[k + 6] }}</small
                >
              </dd>
            </div>
          </dl>
        </article>
        <div class="empty" v-if="!d.rows[g].length">
          <component :is="icons[g]" />
          <p>
            ‘{{ groups[g] }} 추가’를 눌러 첫 {{ groups[g] }} 내역을 등록해
            주세요.
          </p>
        </div>
        <p class="note" v-if="g !== 5">
          <Lightbulb />등록한 이력은 자기소개서와 포트폴리오 작성에 활용됩니다.
        </p>
      </section>
      <section class="panel" v-if="g === 5">
        <h2>미리보기</h2>
        <div v-for="[type, line] in lines" :class="type">{{ line }}</div>
      </section>
    </div>
    <div class="overlay" v-if="modal" @click.self="modal = ''">
      <form
        class="panel dialog"
        @submit.prevent="modal === 'preview' ? exportPdf() : save(modal)"
      >
        <div class="flex">
          <h2>
            {{
              modal === "name"
                ? "이름 변경"
                : modal === "preview"
                  ? "이력서 미리보기"
                  : groups[g] +
                    " " +
                    (modal === "delete" ? "삭제" : index < 0 ? "추가" : "수정")
            }}
          </h2>
          <button type="button" aria-label="닫기" @click="modal = ''">
            <X />
          </button>
        </div>
        <label v-if="modal === 'name'"
          >이름<input required maxlength="20" v-model="row[0]" /></label
        ><template v-else-if="modal === 'edit'">
          <label v-if="!g"
            >학교 구분<select v-model="high">
              <option :value="false">대학교</option>
              <option :value="true">고등학교</option>
            </select></label
          >
          <div v-if="isEmployment" class="inputs">
            <label
              >근무처 명<input required maxlength="255" v-model="row[0]"
            /></label>
            <label
              >고용 유형<select required v-model="row[1]">
                <option value="" disabled>고용 유형 선택</option>
                <option
                  v-for="type in employmentTypes"
                  :key="type"
                  :value="type"
                >
                  {{ type }}
                </option>
              </select></label
            >
            <div class="wide flex work-period">
              <strong>근무 기간</strong>
              <label><input type="checkbox" v-model="working" />근무 중</label>
            </div>
            <label :class="{ wide: working }"
              >시작일<input required type="date" v-model="row[2]"
            /></label>
            <label v-if="!working"
              >종료일<input required type="date" :min="row[2]" v-model="row[3]"
            /></label>
            <label
              >직급<input required maxlength="255" v-model="row[4]"
            /></label>
            <label
              >근무 부서<input required maxlength="255" v-model="row[5]"
            /></label>
            <label class="wide"
              >직무<input required maxlength="255" v-model="row[6]"
            /></label>
            <label class="wide"
              >근무 내용<textarea
                required
                rows="6"
                v-model="row[7]"
                placeholder="담당 업무와 수행한 프로젝트, 성과 등을 작성해 주세요."
              ></textarea>
            </label>
          </div>
          <div v-else class="inputs">
            <label
              v-for="(f, k) in labels"
              :class="{ wide: f.includes('내용') || f.includes('성과') }"
              >{{ f }}
              <select v-if="!g && k === 6" v-model="row[k]">
                <option value="N">N (일반)</option>
                <option value="Y">Y (편입)</option>
              </select>
              <div class="pair" v-else-if="!g && k >= 2">
                <input
                  required
                  type="number"
                  min="0"
                  :step="k < 4 ? 0.01 : 0.1"
                  :max="k < 4 ? row[k + 5] : undefined"
                  v-model="row[k]"
                /><select
                  v-if="k < 4"
                  v-model="row[k + 5]"
                  :aria-label="f + ' 만점'"
                >
                  <option v-for="v in ['4.0', '4.3', '4.5']" :value="v">
                    {{ v }} 만점
                  </option>
                </select>
              </div>
              <textarea
                v-else-if="k === 4"
                required
                rows="5"
                v-model="row[k]"
              ></textarea>
              <input
                v-else
                required
                :type="/일자$|일$/.test(f) ? 'date' : 'text'"
                v-model="row[k]"
              />
            </label></div
        ></template>
        <p v-else-if="modal === 'delete'">
          {{ d.rows[g][index][0] }} 내역을 삭제할까요?
        </p>
        <template v-else
          ><div v-for="[type, line] in lines" :class="type">
            {{ line }}
          </div></template
        >
        <div class="actions">
          <button type="button" class="outline" @click="modal = ''">취소</button
          ><button class="primary" :disabled="busy">
            {{
              modal === "delete"
                ? "삭제"
                : modal === "preview"
                  ? "PDF 다운로드"
                  : "저장"
            }}
          </button>
        </div>
      </form>
    </div>
  </main>
  <main class="wrap" v-else-if="store.loadError">
    <p role="alert">{{ store.loadError }}</p>
    <button @click="store.loadProfile()">다시 시도</button>
    <button v-if="!store.browserOnly" @click="logout">로그아웃</button>
  </main>
  <p v-else>이력을 불러오는 중입니다.</p>
  <div class="toast" role="status" v-if="msg">{{ msg }}</div>
</template>
