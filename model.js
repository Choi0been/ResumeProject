export const groups = [
  "학력",
  "수상 경력",
  "자격증",
  "어학",
  "교육 이수",
  "경험",
];
export const uni = [
  "학교명",
  "전공명",
  "총 학점",
  "전공 학점",
  "총 이수학점",
  "전공 이수학점",
  "편입 여부",
];
export const fields = [
  uni,
  ["수상명", "수상 등급", "수상 기관", "수상 일자"],
  ["자격증명", "자격증 등급", "수여 기관", "합격 일자"],
  ["언어명", "시험명", "시험 일자", "점수"],
  ["교육명", "교육기관", "시작일", "종료일", "교육 내용"],
  ["경험명", "역할", "시작일", "종료일", "경험 및 성과"],
];
export const seed = {
  name: "김싸피",
  url: "",
  questions: [{ q: "", limit: 500, answer: "" }],
  rows: [
    [
      [
        "서울대학교",
        "컴퓨터공학과",
        "4.12",
        "4.25",
        "135.0",
        "78.0",
        "N",
        "4.5",
        "4.5",
      ],
      ["싸피고등학교"],
    ],
    [["SSAFY 공통 프로젝트", "우수상", "삼성전자", "2025-08-20"]],
    [["정보처리기사", "기사", "한국산업인력공단", "2025-06-13"]],
    [["영어", "OPIc", "2025-03-15", "IH"]],
    [],
    [
      [
        "취업 준비 서비스 개발",
        "프론트엔드 개발",
        "2025-07-01",
        "2025-08-20",
        "팀원들과 함께 이력 관리 서비스를 개발했습니다. 반복 입력을 줄이기 위해 공통 입력 폼을 설계하고 사용자 피드백을 반영했습니다.",
      ],
    ],
  ],
};
export function draft({ rows, questions, url }) {
  const items = rows
    .flat()
    .sort((a, b) => b.join("").length - a.join("").length);
  return questions.map(({ q, limit }, i) => {
    const score = (r) =>
      q
        .split(/\s+/)
        .filter((w) => w.length > 1 && r.join(" ").includes(w.slice(0, 2)))
        .length;
    const r = [...items].sort((a, b) => score(b) - score(a))[0];
    const company = new URL(url).hostname.replace(/^www\./, "");
    const intro = /지원|동기/.test(q)
      ? "제가 " +
        company +
        "에 지원한 이유는 그동안 쌓아 온 역량을 실무에 적용하고 싶기 때문입니다. "
      : /협업|팀/.test(q)
        ? "저는 협업할 때 서로의 의견을 구체적인 행동으로 옮기는 것을 중요하게 생각합니다. "
        : "저의 강점은 배운 내용을 실제 문제 해결에 적용하는 자세입니다. ";
    const detail = r
      ? rows[5].includes(r)
        ? "‘" + r[0] + "’에서 " + r[1] + " 역할을 맡았습니다. " + r[4]
        : "‘" +
          r[0] +
          "’ 경험을 통해 전문성을 키웠습니다. " +
          r.slice(1, 3).join(" · ")
      : "";
    return (
      intro +
      detail +
      " 앞으로도 작은 개선을 꾸준히 이어 가며 팀의 목표 달성에 기여하겠습니다."
    ).slice(0, limit);
  });
}
