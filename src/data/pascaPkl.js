export function createDefaultPascaPklData(student, schoolInfo) {
  return {
    academicYear: student?.academicYear || "",
    studentName: student?.name || "",
    nis: student?.nis || "",
    nisn: student?.nisn || "",
    className: student?.className || "",
    programKeahlian: "",
    concentrationKeahlian: "",
    pklPlace: "",
    pklStartDate: "",
    pklEndDate: "",
    instructorName: "",
    advisorName: schoolInfo?.homeroomName || "",
    objectives: [
      {
        id: "pasca-pkl-objective-1",
        objective: "",
        score: "",
        description: "",
      },
    ],
    finalEvaluation: "",
    absences: {
      sick: "",
      permission: "",
      withoutNotice: "",
    },
    leftSignTitle: "Guru Pembimbing",
    leftSignName: schoolInfo?.homeroomName || "",
    leftIdentityLabel: "NIP",
    leftIdentityNumber: "",
    leftSignature: "",
    cityDate: schoolInfo?.cityDate || "",
    rightSignTitle: "Pembimbing Dunia Kerja",
    rightSignName: "",
    rightIdentityLabel: "PTK/NUP",
    rightIdentityNumber: "",
    rightSignature: "",
  };
}

export function normalizePascaPklData(student, schoolInfo, savedData) {
  const defaults = createDefaultPascaPklData(student, schoolInfo);
  if (!savedData || typeof savedData !== "object" || Array.isArray(savedData)) {
    return defaults;
  }

  const savedAbsences =
    savedData.absences && typeof savedData.absences === "object"
      ? savedData.absences
      : {};
  const objectives = Array.isArray(savedData.objectives)
    ? savedData.objectives.map((item, index) => ({
        id: item?.id || `pasca-pkl-objective-${index + 1}`,
        objective: String(item?.objective ?? ""),
        score: String(item?.score ?? ""),
        description: String(item?.description ?? ""),
      }))
    : defaults.objectives;

  return {
    ...defaults,
    ...savedData,
    objectives,
    absences: {
      ...defaults.absences,
      ...savedAbsences,
    },
  };
}
