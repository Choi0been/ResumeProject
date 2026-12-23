export const groups = [
  "학력",
  "수상 경력",
  "자격증",
  "어학",
  "교육 이수",
  "경험",
  "근무 경력",
];
export const employmentIndex = groups.indexOf("근무 경력");
export const historyTabs = [0, 1, 2, 3, 4, employmentIndex];
export const employmentTypes = ["정규직", "계약직", "인턴", "아르바이트"];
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
  [
    "근무처 명",
    "고용 유형",
    "시작일",
    "종료일",
    "직급",
    "근무 부서",
    "직무",
    "근무 내용",
  ],
];
export const emptyLetter = () => ({
  company: "",
  jobTitle: "",
  jobDescription: "",
  url: "",
  questions: [{ q: "", limit: 500, answer: "" }],
});
export const emptyProfile = {
  name: "사용자",
  ...emptyLetter(),
  rows: groups.map(() => []),
};
