import React, { useMemo, useState } from "react";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import { FiCheckCircle, FiCalendar } from "react-icons/fi";
import Badge from "../../../components/Badge/Badge";
import ReportTable from "../../../reporttable/ReportTable";
import {
  getStaff,
  getAttendanceLogs,
  markStaffAttendance,
  markAllPresentForDate,
  getMonthlyAttendanceSummary,
} from "../staffStore";
import styles from "../Staff.module.css";

const ATTENDANCE_STATUSES = [
  { key: "Present", label: "Present", variant: "success" },
  { key: "Half Day", label: "Half Day", variant: "warning" },
  { key: "Leave", label: "Leave", variant: "info" },
  { key: "Absent", label: "Absent", variant: "danger" },
];

const AttendanceTab = ({ onDataChanged }) => {
  const [selectedDate, setSelectedDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [logs, setLogs] = useState(() => getAttendanceLogs());

  const staffList = useMemo(
    () => getStaff().filter((s) => s.status !== "Inactive"),
    []
  );

  const monthKey = selectedDate ? selectedDate.slice(0, 7) : dayjs().format("YYYY-MM");

  const logMap = useMemo(() => {
    const map = new Map();
    logs
      .filter((l) => l.date === selectedDate)
      .forEach((l) => map.set(l.staffId, l));
    return map;
  }, [logs, selectedDate]);

  const handleMark = (staffId, status) => {
    markStaffAttendance({ date: selectedDate, staffId, status });
    setLogs(getAttendanceLogs());
    onDataChanged?.();
  };

  const handleMarkAllPresent = () => {
    markAllPresentForDate(selectedDate);
    setLogs(getAttendanceLogs());
    onDataChanged?.();
    Swal.fire({
      icon: "success",
      title: "Attendance Updated",
      text: `Marked daily attendance for ${dayjs(selectedDate).format("DD MMM YYYY")}.`,
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const rows = useMemo(
    () =>
      staffList.map((s) => {
        const todayEntry = logMap.get(s.id);
        const monthly = getMonthlyAttendanceSummary(s.id, monthKey);
        return {
          ...s,
          todayStatus: todayEntry?.status || "Unmarked",
          monthPresent: monthly.present,
          monthHalfDay: monthly.halfDay,
          monthLeave: monthly.leave,
          monthAbsent: monthly.absent,
          lopDays: monthly.lopDays,
        };
      }),
    [staffList, logMap, monthKey]
  );

  const columns = [
    { key: "id", label: "Staff ID" },
    { key: "name", label: "Staff Name" },
    { key: "department", label: "Department" },
    { key: "branch", label: "Branch" },
    {
      key: "todayStatus",
      label: `Mark (${dayjs(selectedDate).format("DD MMM")})`,
      sortable: false,
      render: (r) => (
        <div className={styles.attPillGroup}>
          {ATTENDANCE_STATUSES.map((st) => {
            const active = r.todayStatus === st.key;
            return (
              <button
                key={st.key}
                type="button"
                className={`${styles.attPill} ${
                  active ? styles[`attPill_${st.variant}`] : ""
                }`}
                onClick={() => handleMark(r.id, st.key)}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      ),
      exportValue: (r) => r.todayStatus,
    },
    {
      key: "monthPresent",
      label: "Present (Mo.)",
      align: "right",
      render: (r) => <Badge variant="success">{r.monthPresent} d</Badge>,
      exportValue: (r) => r.monthPresent,
    },
    {
      key: "monthLeave",
      label: "Leave / Half",
      align: "right",
      render: (r) => `${r.monthLeave} L / ${r.monthHalfDay} H`,
      exportValue: (r) => `${r.monthLeave} L / ${r.monthHalfDay} H`,
    },
    {
      key: "lopDays",
      label: "LOP Days",
      align: "right",
      render: (r) =>
        r.lopDays > 0 ? (
          <Badge variant="danger">{r.lopDays} d</Badge>
        ) : (
          <Badge variant="default">0 d</Badge>
        ),
      exportValue: (r) => r.lopDays,
    },
  ];

  return (
    <div className={styles.tabSection}>
      <div className={styles.toolbarCard}>
        <div className={styles.toolbarLeft}>
          <FiCalendar size={16} color="var(--fg-sky-700)" />
          <label className={styles.inlineLabel}>
            Attendance Date:
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className={styles.dateInput}
            />
          </label>
          <span className={styles.helperText}>
            LOP days automatically deduct in {dayjs(`${monthKey}-01`).format("MMM YYYY")} Payroll.
          </span>
        </div>

        <button
          type="button"
          className={styles.primaryActionBtn}
          onClick={handleMarkAllPresent}
        >
          <FiCheckCircle size={15} /> Mark All Present
        </button>
      </div>

      <ReportTable
        key={`attendance-${selectedDate}`}
        columns={columns}
        rows={rows}
        title={`staff-attendance-${selectedDate}`}
      />
    </div>
  );
};

export default AttendanceTab;
