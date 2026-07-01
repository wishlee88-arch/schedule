"use client";

import { useState } from "react";

type Schedule = {
  id: number;
  title: string;
  date: string;
  time: string;
  category: "meeting" | "task" | "reminder";
  status: "upcoming" | "done" | "cancelled";
};

const CATEGORY_COLORS = {
  meeting: "bg-blue-100 text-blue-700",
  task: "bg-purple-100 text-purple-700",
  reminder: "bg-yellow-100 text-yellow-700",
};

const CATEGORY_DOT = {
  meeting: "bg-blue-500",
  task: "bg-purple-500",
  reminder: "bg-yellow-500",
};

const STATUS_COLORS = {
  upcoming: "bg-green-100 text-green-700",
  done: "bg-gray-100 text-gray-500",
  cancelled: "bg-red-100 text-red-500",
};

const INITIAL: Schedule[] = [
  { id: 1, title: "팀 주간 회의", date: "2026-07-01", time: "10:00", category: "meeting", status: "upcoming" },
  { id: 2, title: "기획서 초안 작성", date: "2026-07-01", time: "14:00", category: "task", status: "done" },
  { id: 3, title: "클라이언트 미팅", date: "2026-07-02", time: "11:00", category: "meeting", status: "upcoming" },
  { id: 4, title: "보고서 제출 마감", date: "2026-07-03", time: "18:00", category: "reminder", status: "upcoming" },
  { id: 5, title: "디자인 리뷰", date: "2026-07-04", time: "15:00", category: "meeting", status: "cancelled" },
];

const EMPTY_FORM = { title: "", date: "", time: "", category: "task" as Schedule["category"] };

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function buildCalendarDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function toDateStr(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export default function ScheduleAdmin() {
  const today = new Date();
  const [schedules, setSchedules] = useState<Schedule[]>(INITIAL);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [filter, setFilter] = useState<"all" | Schedule["status"]>("all");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState<number | null>(null);
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const filtered = filter === "all" ? schedules : schedules.filter((s) => s.status === filter);

  function openAdd(date?: string) {
    setForm({ ...EMPTY_FORM, date: date ?? "" });
    setEditId(null);
    setShowModal(true);
  }

  function openEdit(s: Schedule) {
    setForm({ title: s.title, date: s.date, time: s.time, category: s.category });
    setEditId(s.id);
    setShowModal(true);
  }

  function handleSave() {
    if (!form.title || !form.date || !form.time) return;
    if (editId !== null) {
      setSchedules((prev) => prev.map((s) => (s.id === editId ? { ...s, ...form } : s)));
    } else {
      setSchedules((prev) => [...prev, { id: Date.now(), ...form, status: "upcoming" }]);
    }
    setShowModal(false);
  }

  function handleDelete(id: number) {
    setSchedules((prev) => prev.filter((s) => s.id !== id));
  }

  function cycleStatus(s: Schedule) {
    const next: Record<Schedule["status"], Schedule["status"]> = {
      upcoming: "done",
      done: "cancelled",
      cancelled: "upcoming",
    };
    setSchedules((prev) => prev.map((item) => (item.id === s.id ? { ...item, status: next[item.status] } : item)));
  }

  const stats = {
    total: schedules.length,
    upcoming: schedules.filter((s) => s.status === "upcoming").length,
    done: schedules.filter((s) => s.status === "done").length,
    cancelled: schedules.filter((s) => s.status === "cancelled").length,
  };

  const calCells = buildCalendarDays(calYear, calMonth);
  const todayStr = toDateStr(today.getFullYear(), today.getMonth(), today.getDate());

  const selectedSchedules = selectedDate
    ? schedules.filter((s) => s.date === selectedDate).sort((a, b) => a.time.localeCompare(b.time))
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">일정 관리</h1>
          <p className="text-sm text-gray-500 mt-0.5">Schedule Admin Dashboard</p>
        </div>
        <button
          onClick={() => openAdd()}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          + 일정 추가
        </button>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[
            { label: "전체", value: stats.total, color: "text-gray-800" },
            { label: "예정", value: stats.upcoming, color: "text-green-600" },
            { label: "완료", value: stats.done, color: "text-gray-500" },
            { label: "취소", value: stats.cancelled, color: "text-red-500" },
          ].map((st) => (
            <div key={st.label} className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-sm text-gray-500">{st.label}</p>
              <p className={`text-3xl font-bold mt-1 ${st.color}`}>{st.value}</p>
            </div>
          ))}
        </div>

        {/* View toggle + Filter */}
        <div className="flex items-center justify-between mb-4">
          {/* List filter (only in list view) */}
          <div className="flex gap-2">
            {view === "list" &&
              (["all", "upcoming", "done", "cancelled"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    filter === f
                      ? "bg-blue-600 text-white"
                      : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {{ all: "전체", upcoming: "예정", done: "완료", cancelled: "취소" }[f]}
                </button>
              ))}
          </div>

          {/* View toggle */}
          <div className="flex bg-white border border-gray-200 rounded-lg p-0.5">
            <button
              onClick={() => setView("list")}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                view === "list" ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              목록
            </button>
            <button
              onClick={() => setView("calendar")}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                view === "calendar" ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              캘린더
            </button>
          </div>
        </div>

        {/* LIST VIEW */}
        {view === "list" && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">제목</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">날짜</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">시간</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">분류</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">상태</th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">작업</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-400">
                      일정이 없습니다.
                    </td>
                  </tr>
                )}
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{s.title}</td>
                    <td className="px-4 py-3 text-gray-600">{s.date}</td>
                    <td className="px-4 py-3 text-gray-600">{s.time}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CATEGORY_COLORS[s.category]}`}>
                        {{ meeting: "회의", task: "작업", reminder: "리마인더" }[s.category]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => cycleStatus(s)}
                        className={`px-2 py-0.5 rounded-full text-xs font-medium cursor-pointer ${STATUS_COLORS[s.status]}`}
                      >
                        {{ upcoming: "예정", done: "완료", cancelled: "취소" }[s.status]}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(s)} className="text-blue-600 hover:text-blue-800 text-xs font-medium">
                          편집
                        </button>
                        <button onClick={() => handleDelete(s.id)} className="text-red-500 hover:text-red-700 text-xs font-medium">
                          삭제
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* CALENDAR VIEW */}
        {view === "calendar" && (
          <div className="flex gap-4">
            {/* Calendar grid */}
            <div className="flex-1 bg-white rounded-xl border border-gray-200 overflow-hidden">
              {/* Month navigation */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
                <button
                  onClick={() => {
                    if (calMonth === 0) { setCalMonth(11); setCalYear((y) => y - 1); }
                    else setCalMonth((m) => m - 1);
                    setSelectedDate(null);
                  }}
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-gray-100 text-gray-500"
                >
                  ‹
                </button>
                <span className="font-semibold text-gray-800 text-sm">
                  {calYear}년 {calMonth + 1}월
                </span>
                <button
                  onClick={() => {
                    if (calMonth === 11) { setCalMonth(0); setCalYear((y) => y + 1); }
                    else setCalMonth((m) => m + 1);
                    setSelectedDate(null);
                  }}
                  className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-gray-100 text-gray-500"
                >
                  ›
                </button>
              </div>

              {/* Weekday headers */}
              <div className="grid grid-cols-7 border-b border-gray-100">
                {WEEKDAYS.map((d, i) => (
                  <div
                    key={d}
                    className={`text-center text-xs font-medium py-2 ${
                      i === 0 ? "text-red-400" : i === 6 ? "text-blue-400" : "text-gray-400"
                    }`}
                  >
                    {d}
                  </div>
                ))}
              </div>

              {/* Day cells */}
              <div className="grid grid-cols-7">
                {calCells.map((day, idx) => {
                  const dateStr = day ? toDateStr(calYear, calMonth, day) : null;
                  const daySchedules = dateStr ? schedules.filter((s) => s.date === dateStr) : [];
                  const isToday = dateStr === todayStr;
                  const isSelected = dateStr === selectedDate;
                  const col = idx % 7;

                  return (
                    <div
                      key={idx}
                      onClick={() => day && setSelectedDate(isSelected ? null : dateStr!)}
                      className={`min-h-[80px] p-1.5 border-b border-r border-gray-100 last:border-r-0 ${
                        day ? "cursor-pointer" : ""
                      } ${isSelected ? "bg-blue-50" : day ? "hover:bg-gray-50" : "bg-gray-50/50"}`}
                    >
                      {day && (
                        <>
                          <div className="flex items-center justify-end mb-1">
                            <span
                              className={`text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full ${
                                isToday
                                  ? "bg-blue-600 text-white"
                                  : col === 0
                                  ? "text-red-400"
                                  : col === 6
                                  ? "text-blue-400"
                                  : "text-gray-700"
                              }`}
                            >
                              {day}
                            </span>
                          </div>
                          <div className="space-y-0.5">
                            {daySchedules.slice(0, 3).map((s) => (
                              <div
                                key={s.id}
                                className={`flex items-center gap-1 px-1 py-0.5 rounded text-[10px] leading-tight truncate ${
                                  s.status === "cancelled"
                                    ? "opacity-40 line-through"
                                    : s.status === "done"
                                    ? "opacity-60"
                                    : ""
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${CATEGORY_DOT[s.category]}`} />
                                <span className="truncate text-gray-700">{s.time} {s.title}</span>
                              </div>
                            ))}
                            {daySchedules.length > 3 && (
                              <div className="text-[10px] text-gray-400 pl-1">+{daySchedules.length - 3}개 더</div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Side panel: selected date details */}
            <div className="w-64 flex-shrink-0">
              {selectedDate ? (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-800">
                      {selectedDate.replace(/-/g, ".")}
                    </span>
                    <button
                      onClick={() => openAdd(selectedDate)}
                      className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                    >
                      + 추가
                    </button>
                  </div>
                  {selectedSchedules.length === 0 ? (
                    <div className="py-10 text-center text-sm text-gray-400">일정 없음</div>
                  ) : (
                    <ul className="divide-y divide-gray-100">
                      {selectedSchedules.map((s) => (
                        <li key={s.id} className="px-4 py-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium text-gray-900 truncate ${s.status === "cancelled" ? "line-through opacity-50" : ""}`}>
                                {s.title}
                              </p>
                              <div className="flex items-center gap-1.5 mt-1">
                                <span className="text-xs text-gray-500">{s.time}</span>
                                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium ${CATEGORY_COLORS[s.category]}`}>
                                  {{ meeting: "회의", task: "작업", reminder: "리마인더" }[s.category]}
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col gap-1 items-end">
                              <button
                                onClick={() => cycleStatus(s)}
                                className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium ${STATUS_COLORS[s.status]}`}
                              >
                                {{ upcoming: "예정", done: "완료", cancelled: "취소" }[s.status]}
                              </button>
                              <div className="flex gap-1">
                                <button onClick={() => openEdit(s)} className="text-[10px] text-blue-500 hover:text-blue-700">편집</button>
                                <button onClick={() => handleDelete(s.id)} className="text-[10px] text-red-400 hover:text-red-600">삭제</button>
                              </div>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-200 py-10 text-center">
                  <p className="text-sm text-gray-400">날짜를 클릭하면<br />일정을 확인할 수 있어요</p>
                </div>
              )}

              {/* Legend */}
              <div className="mt-3 bg-white rounded-xl border border-gray-200 px-4 py-3">
                <p className="text-xs font-medium text-gray-500 mb-2">분류</p>
                <div className="space-y-1.5">
                  {(["meeting", "task", "reminder"] as const).map((c) => (
                    <div key={c} className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${CATEGORY_DOT[c]}`} />
                      <span className="text-xs text-gray-600">{{ meeting: "회의", task: "작업", reminder: "리마인더" }[c]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              {editId !== null ? "일정 편집" : "일정 추가"}
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">제목</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="일정 제목"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">날짜</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">시간</label>
                  <input
                    type="time"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">분류</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as Schedule["category"] })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="meeting">회의</option>
                  <option value="task">작업</option>
                  <option value="reminder">리마인더</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2 text-sm font-medium hover:bg-gray-50"
              >
                취소
              </button>
              <button
                onClick={handleSave}
                className="flex-1 bg-blue-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-blue-700"
              >
                저장
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
