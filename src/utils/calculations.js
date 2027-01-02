import { RAPORT_TYPES, DEFAULT_PREDICATES } from "../data/defaultData.js";

export function normalizeClassNameKey(className) {
  const normalized = String(className || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/^(?:kelas[\s-]*)?(?:xii|12|dua[\s-]*belas)(?=$|[^a-z0-9]|[a-z])/, "xii")
    .replace(/\s*\(\s*dua\s+belas\s*\)/, "")
    .replace(/\s+/g, " ");
  return normalized.replace(/[^a-z0-9]/g, "");
}

export function normalizeClassScope(className) {
  const normalized = String(className || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/^(?:kelas|grade|tingkat|jenjang)[\s-]*/, "")
    .replace(/\([^)]*\)/g, "")
    .trim();
  const match = normalized.match(/^([ivxlcdm]+|\d+)\s*(.*)$/i);
  if (!match) return normalizeClassNameKey(className);
  const romanLevels = {
    i: "1",
    ii: "2",
    iii: "3",
    iv: "4",
    v: "5",
    vi: "6",
    vii: "7",
    viii: "8",
    ix: "9",
    x: "10",
    xi: "11",
    xii: "12",
  };
  const level = romanLevels[match[1]] || match[1];
  return `${level}${normalizeClassNameKey(match[2])}`;
}

export function getItemClassScopes(item) {
  const scopes = [
    item?.className,
    item?.classNames,
    item?.classes,
    item?.kelas,
  ].flatMap((value) => (Array.isArray(value) ? value : [value]));
  return [...new Set(scopes.map(normalizeClassScope).filter(Boolean))];
}

export function getItemsForStudent(items = [], student) {
  const classScope = normalizeClassScope(student?.className);
  const matchingItems = items.filter((item) => {
    const scopes = getItemClassScopes(item);
    return scopes.length === 0 || (classScope && scopes.includes(classScope));
  });
  const scopedNames = new Set(
    matchingItems
      .filter((item) => getItemClassScopes(item).length > 0)
      .map((item) => String(item.name || "").trim().toLowerCase())
  );
  return matchingItems.filter((item) => {
    if (getItemClassScopes(item).length > 0) return true;
    return !scopedNames.has(String(item.name || "").trim().toLowerCase());
  });
}

export function getPredicate(score, predicates = DEFAULT_PREDICATES) {
  const num = Number(score) || 0;
  const sorted = [...predicates].sort((a, b) => Number(b.min) - Number(a.min));
  const matched = sorted.find((p) => num >= Number(p.min)) || sorted[sorted.length - 1];
  return matched ? `${matched.label} ${matched.arabic || ""}`.trim() : "-";
}

export function getStatusLabel(score, kkm) {
  const num = Number(score) || 0;
  const target = Number(kkm) || 0;
  return num >= target ? "Tuntas" : "Belum Tuntas";
}

export function isSemesterTwo(semester) {
  const normalized = String(semester || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return /\b(2|dua|ii|genap)\b/.test(normalized);
}

export function isGradeTwelve(className) {
  const normalized = String(className || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return (
    /\b(xii|12|dua\s+belas)\b/.test(normalized) ||
    /^(?:kelas[\s-]*)?(?:xii|12)(?=[a-z])/.test(normalized.trim())
  );
}

export function calculateRaportSummary(
  typeKey,
  items = [],
  studentGrades = {},
  predicates = DEFAULT_PREDICATES,
  useWeights = RAPORT_TYPES[typeKey]?.useWeight ?? false
) {
  const config = RAPORT_TYPES[typeKey];
  if (!config || items.length === 0) {
    return {
      rows: [],
      totalScore: 0,
      averageScore: 0,
      finalPredicate: getPredicate(0, predicates),
      finalStatus: "Belum Tuntas",
    };
  }

  let totalScore = 0;
  let weightedSum = 0;
  let totalWeight = 0;

  const rows = items.map((item, idx) => {
    const rawVal = studentGrades[item.id];
    const score = rawVal === "" || rawVal === undefined || rawVal === null ? 0 : Number(rawVal);
    const clampedScore = Math.max(0, Math.min(100, isNaN(score) ? 0 : score));
    const kkm = Number(item.kkm) || 0;
    const weight = Number(item.weight) || 0;

    totalScore += clampedScore;
    weightedSum += (clampedScore * weight) / 100;
    totalWeight += weight;

    return {
      no: idx + 1,
      id: item.id,
      name: item.name,
      kkm,
      weight,
      score: clampedScore,
      predicate: getPredicate(clampedScore, predicates),
      status: getStatusLabel(clampedScore, kkm),
    };
  });

  let averageScore = 0;
  if (useWeights && totalWeight > 0) {
    averageScore = totalWeight === 100 ? weightedSum : (weightedSum / totalWeight) * 100;
  } else {
    averageScore = totalScore / items.length;
  }

  const roundedAvg = Number(averageScore.toFixed(1));
  const avgKkm = items.reduce((acc, it) => acc + (Number(it.kkm) || 0), 0) / items.length;

  return {
    rows,
    totalScore: Number(totalScore.toFixed(1)),
    averageScore: roundedAvg,
    totalWeight,
    finalPredicate: getPredicate(roundedAvg, predicates),
    finalStatus: roundedAvg >= avgKkm ? "Tuntas" : "Belum Tuntas",
  };
}

export function computeRankings({
  students,
  itemsByType,
  scopeType = "all", // "all" | "combined"
  selectedClass = "ALL",
  selectedType = "umum", // "umum" | "diniyah" | "tahfidz"
  predicates = DEFAULT_PREDICATES,
  useWeightsByType = {},
}) {
  const filteredStudents =
    selectedClass === "ALL"
      ? students
      : students.filter((s) => (s.className || "").trim() === selectedClass);

  const computed = filteredStudents.map((student) => {
    if (scopeType === "combined") {
      const umum = calculateRaportSummary(
        "umum",
        getItemsForStudent(itemsByType.umum || [], student),
        student.grades?.umum || {},
        predicates,
        useWeightsByType.umum ?? RAPORT_TYPES.umum.useWeight
      );
      const diniyah = calculateRaportSummary(
        "diniyah",
        getItemsForStudent(itemsByType.diniyah || [], student),
        student.grades?.diniyah || {},
        predicates,
        useWeightsByType.diniyah ?? RAPORT_TYPES.diniyah.useWeight
      );
      const tahfidz = calculateRaportSummary(
        "tahfidz",
        getItemsForStudent(itemsByType.tahfidz || [], student),
        student.grades?.tahfidz || {},
        predicates,
        useWeightsByType.tahfidz ?? RAPORT_TYPES.tahfidz.useWeight
      );

      const totalScore = Number((umum.totalScore + diniyah.totalScore + tahfidz.totalScore).toFixed(1));
      const averageScore = Number(
        ((umum.averageScore + diniyah.averageScore + tahfidz.averageScore) / 3).toFixed(1)
      );

      return {
        studentId: student.id,
        name: student.name,
        nisn: student.nisn,
        className: student.className,
        totalScore,
        averageScore,
        predicate: getPredicate(averageScore, predicates),
      };
    }

    const summary = calculateRaportSummary(
      selectedType,
      getItemsForStudent(itemsByType[selectedType] || [], student),
      student.grades?.[selectedType] || {},
      predicates,
      useWeightsByType[selectedType] ?? RAPORT_TYPES[selectedType]?.useWeight ?? false
    );

    return {
      studentId: student.id,
      name: student.name,
      nisn: student.nisn,
      className: student.className,
      totalScore: summary.totalScore,
      averageScore: summary.averageScore,
      predicate: summary.finalPredicate,
    };
  });

  computed.sort((a, b) => {
    if (b.averageScore !== a.averageScore) return b.averageScore - a.averageScore;
    return b.totalScore - a.totalScore;
  });

  return computed.map((row, index) => ({
    ...row,
    rank: index + 1,
  }));
}

