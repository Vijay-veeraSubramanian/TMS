import React, { useMemo, useState } from "react";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import {
  FiPlay,
  FiDollarSign,
  FiCheckCircle,
  FiPlus,
  FiPrinter,
  FiX,
} from "react-icons/fi";
import Badge from "../../../components/Badge/Badge";
import BankSelect from "../../../components/Select/BankSelect";
import ReportTable from "../../../reporttable/ReportTable";
import { isBankPaymentMode } from "../../../services/bankStore";
import {
  getStaff,
  getPayrollRuns,
  generateMonthlyPayroll,
  markPayrollPaid,
  getStaffAdvances,
  recordStaffAdvance,
} from "../staffStore";
import styles from "../Staff.module.css";

const formatInr = (val) => `₹${Math.round(Number(val) || 0).toLocaleString("en-IN")}`;

const PayrollTab = ({ onDataChanged }) => {
  const [monthKey, setMonthKey] = useState(dayjs().format("YYYY-MM"));
  const [runs, setRuns] = useState(() => getPayrollRuns());
  const [advances, setAdvances] = useState(() => getStaffAdvances());
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [payslipRow, setPayslipRow] = useState(null);
  const [paySalaryTarget, setPaySalaryTarget] = useState(null);
  const [salaryPayMode, setSalaryPayMode] = useState("Bank (NEFT/IMPS)");
  const [salaryBankId, setSalaryBankId] = useState("");
  const [salaryBankName, setSalaryBankName] = useState("");

  const [advForm, setAdvForm] = useState({
    staffId: "",
    amount: "",
    paymentMode: "UPI",
    bankAccountId: "",
    bankAccountName: "",
    date: dayjs().format("YYYY-MM-DD"),
    notes: "",
  });

  const staffList = useMemo(() => getStaff().filter((s) => s.status !== "Inactive"), []);

  const monthRuns = useMemo(
    () => runs.filter((r) => r.monthKey === monthKey),
    [runs, monthKey]
  );

  const payrollTotals = useMemo(() => {
    return monthRuns.reduce(
      (acc, r) => {
        acc.gross += Number(r.grossSalary) || 0;
        acc.deductions +=
          (Number(r.lopDeduction) || 0) +
          (Number(r.statutoryDeduction) || 0) +
          (Number(r.advanceRecovery) || 0);
        acc.net += Number(r.netPayable) || 0;
        if (r.status === "Paid") acc.paid += Number(r.netPayable) || 0;
        else acc.pending += Number(r.netPayable) || 0;
        return acc;
      },
      { gross: 0, deductions: 0, net: 0, paid: 0, pending: 0 }
    );
  }, [monthRuns]);

  const handleGenerate = () => {
    generateMonthlyPayroll(monthKey);
    setRuns(getPayrollRuns());
    onDataChanged?.();
    Swal.fire({
      icon: "success",
      title: "Payroll Generated",
      text: `Salary sheet prepared for ${dayjs(`${monthKey}-01`).format("MMMM YYYY")} (including attendance LOP & open advances).`,
      confirmButtonColor: "var(--fg-sky-700)",
      timer: 2000,
      showConfirmButton: false,
    });
  };

  const handlePaySalary = (row) => {
    setPaySalaryTarget(row);
    setSalaryPayMode(row.paymentMode || "Bank (NEFT/IMPS)");
    setSalaryBankId("");
    setSalaryBankName("");
  };

  const handleConfirmSalaryPayout = (e) => {
    e.preventDefault();
    if (!paySalaryTarget) return;
    const bankRouted = isBankPaymentMode(salaryPayMode);
    markPayrollPaid(paySalaryTarget.id, {
      paymentMode: salaryPayMode,
      bankAccountId: bankRouted ? salaryBankId : null,
      bankAccountName: bankRouted ? salaryBankName : "",
    });
    const paidRow = paySalaryTarget;
    setPaySalaryTarget(null);
    setRuns(getPayrollRuns());
    setAdvances(getStaffAdvances());
    onDataChanged?.();
    Swal.fire({
      icon: "success",
      title: "Salary Paid & Synced",
      text: `${formatInr(paidRow.netPayable)} paid to ${paidRow.staffName} and posted to Office Expenses${bankRouted ? " & Bank Ledger" : ""}.`,
      timer: 2000,
      showConfirmButton: false,
    });
  };

  const handleCreateAdvance = (e) => {
    e.preventDefault();
    if (!advForm.staffId || Number(advForm.amount) <= 0) return;
    const bankRouted = isBankPaymentMode(advForm.paymentMode);
    recordStaffAdvance({
      ...advForm,
      bankAccountId: bankRouted ? advForm.bankAccountId : null,
      bankAccountName: bankRouted ? advForm.bankAccountName : "",
    });
    setAdvances(getStaffAdvances());
    setShowAdvanceModal(false);
    setAdvForm({
      staffId: "",
      amount: "",
      paymentMode: "UPI",
      bankAccountId: "",
      bankAccountName: "",
      date: dayjs().format("YYYY-MM-DD"),
      notes: "",
    });
    onDataChanged?.();
    Swal.fire({
      icon: "success",
      title: "Advance Recorded",
      text: "Staff advance saved and synced to Expenses (auto-recovers in next payroll).",
      timer: 1800,
      showConfirmButton: false,
    });
  };

  const columns = [
    { key: "staffId", label: "Staff ID" },
    { key: "staffName", label: "Staff Name" },
    { key: "department", label: "Department" },
    {
      key: "grossSalary",
      label: "Gross (₹)",
      align: "right",
      render: (r) => formatInr(r.grossSalary),
      exportValue: (r) => r.grossSalary,
    },
    {
      key: "lopDeduction",
      label: "LOP Ded.",
      align: "right",
      render: (r) =>
        r.lopDeduction > 0 ? `${formatInr(r.lopDeduction)} (${r.lopDays}d)` : "₹0",
      exportValue: (r) => r.lopDeduction,
    },
    {
      key: "advanceRecovery",
      label: "Adv. Recov.",
      align: "right",
      render: (r) => formatInr(r.advanceRecovery),
      exportValue: (r) => r.advanceRecovery,
    },
    {
      key: "statutoryDeduction",
      label: "PF / Stat.",
      align: "right",
      render: (r) => formatInr(r.statutoryDeduction),
      exportValue: (r) => r.statutoryDeduction,
    },
    {
      key: "netPayable",
      label: "Net Payable (₹)",
      align: "right",
      render: (r) => <strong>{formatInr(r.netPayable)}</strong>,
      exportValue: (r) => r.netPayable,
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <Badge variant={r.status === "Paid" ? "success" : "warning"}>
          {r.status}
        </Badge>
      ),
      exportValue: (r) => r.status,
    },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (r) => (
        <div className={styles.rowActions}>
          {r.status !== "Paid" ? (
            <button
              type="button"
              className={styles.payBtn}
              onClick={() => handlePaySalary(r)}
            >
              <FiCheckCircle size={13} /> Pay
            </button>
          ) : (
            <button
              type="button"
              className={styles.viewBtn}
              onClick={() => setPayslipRow(r)}
            >
              <FiPrinter size={13} /> Slip
            </button>
          )}
        </div>
      ),
      exportValue: (r) => r.paidDate || "Pending",
    },
  ];

  const summaryRow = {
    staffId: "TOTAL",
    grossSalary: formatInr(payrollTotals.gross),
    netPayable: formatInr(payrollTotals.net),
    status: `Paid: ${formatInr(payrollTotals.paid)}`,
    exportValues: {
      staffId: "TOTAL",
      grossSalary: payrollTotals.gross,
      netPayable: payrollTotals.net,
      status: payrollTotals.paid,
    },
  };

  const advanceColumns = [
    { key: "id", label: "Advance ID" },
    { key: "date", label: "Date" },
    { key: "staffName", label: "Staff" },
    { key: "paymentMode", label: "Mode" },
    {
      key: "amount",
      label: "Given (₹)",
      align: "right",
      render: (r) => formatInr(r.amount),
      exportValue: (r) => r.amount,
    },
    {
      key: "recoveredAmount",
      label: "Recovered (₹)",
      align: "right",
      render: (r) => formatInr(r.recoveredAmount),
      exportValue: (r) => r.recoveredAmount,
    },
    {
      key: "balance",
      label: "Balance (₹)",
      align: "right",
      render: (r) => (
        <Badge variant={r.balance > 0 ? "warning" : "success"}>
          {formatInr(r.balance)}
        </Badge>
      ),
      exportValue: (r) => r.balance,
    },
    { key: "notes", label: "Remarks" },
  ];

  return (
    <div className={styles.tabSection}>
      <div className={styles.toolbarCard}>
        <div className={styles.toolbarLeft}>
          <label className={styles.inlineLabel}>
            Payroll Month:
            <input
              type="month"
              value={monthKey}
              onChange={(e) => setMonthKey(e.target.value)}
              className={styles.dateInput}
            />
          </label>
          <span className={styles.helperText}>
            Paid salaries automatically post to Expenses (`Office &amp; Overheads`) &amp; Income Reports.
          </span>
        </div>

        <div className={styles.toolbarRight}>
          <button
            type="button"
            className={styles.secondaryActionBtn}
            onClick={() => setShowAdvanceModal(true)}
          >
            <FiPlus size={14} /> Give Advance
          </button>
          <button
            type="button"
            className={styles.primaryActionBtn}
            onClick={handleGenerate}
          >
            <FiPlay size={14} /> Generate {dayjs(`${monthKey}-01`).format("MMM YYYY")} Sheet
          </button>
        </div>
      </div>

      <div className={styles.payrollMiniStats}>
        <div>
          <span>Gross Payroll</span>
          <strong>{formatInr(payrollTotals.gross)}</strong>
        </div>
        <div>
          <span>Total Deductions</span>
          <strong>{formatInr(payrollTotals.deductions)}</strong>
        </div>
        <div>
          <span>Paid Out</span>
          <strong className={styles.profitGreen}>{formatInr(payrollTotals.paid)}</strong>
        </div>
        <div>
          <span>Pending Payout</span>
          <strong className={styles.dangerText}>{formatInr(payrollTotals.pending)}</strong>
        </div>
      </div>

      <ReportTable
        key={`payroll-${monthKey}`}
        columns={columns}
        rows={monthRuns}
        summaryRow={monthRuns.length > 0 ? summaryRow : null}
        title={`staff-payroll-${monthKey}`}
      />

      <div className={styles.sectionBlock}>
        <div className={styles.sectionSubHead}>
          <h4>
            <FiDollarSign size={15} /> Staff Salary Advances &amp; Recovery Ledger
          </h4>
        </div>
        <ReportTable
          key="staff-advances"
          columns={advanceColumns}
          rows={advances}
          title="staff-advances-ledger"
          pageSize={5}
        />
      </div>

      {/* Record Advance Modal */}
      {showAdvanceModal && (
        <div className={styles.modalBackdrop} onClick={() => setShowAdvanceModal(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h3>Record Staff Salary Advance</h3>
              <button
                type="button"
                className={styles.closeIconBtn}
                onClick={() => setShowAdvanceModal(false)}
              >
                <FiX size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateAdvance} className={styles.modalForm}>
              <label>
                Staff Member *
                <select
                  required
                  value={advForm.staffId}
                  onChange={(e) => setAdvForm((p) => ({ ...p, staffId: e.target.value }))}
                >
                  <option value="">Select staff...</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.id}) — {s.designation}
                    </option>
                  ))}
                </select>
              </label>

              <div className={styles.modalTwoCol}>
                <label>
                  Amount (₹) *
                  <input
                    type="number"
                    min="1"
                    required
                    value={advForm.amount}
                    onChange={(e) => setAdvForm((p) => ({ ...p, amount: e.target.value }))}
                    placeholder="e.g. 3000"
                  />
                </label>
                <label>
                  Date
                  <input
                    type="date"
                    value={advForm.date}
                    onChange={(e) => setAdvForm((p) => ({ ...p, date: e.target.value }))}
                  />
                </label>
              </div>

              <label>
                Payment Mode
                <select
                  value={advForm.paymentMode}
                  onChange={(e) => setAdvForm((p) => ({ ...p, paymentMode: e.target.value }))}
                >
                  <option value="UPI">UPI</option>
                  <option value="Bank (NEFT/IMPS)">Bank (NEFT/IMPS)</option>
                  <option value="Cash">Cash</option>
                </select>
              </label>

              {isBankPaymentMode(advForm.paymentMode) && (
                <BankSelect
                  flowType="out"
                  label="Debit Advance From Bank"
                  value={advForm.bankAccountId}
                  amount={advForm.amount}
                  onChange={(id, name) =>
                    setAdvForm((p) => ({ ...p, bankAccountId: id, bankAccountName: name }))
                  }
                />
              )}

              <label>
                Notes
                <input
                  type="text"
                  value={advForm.notes}
                  onChange={(e) => setAdvForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Reason / recovery note"
                />
              </label>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.secondaryActionBtn}
                  onClick={() => setShowAdvanceModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.primaryActionBtn}>
                  Save &amp; Post Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Salary Payout & Bank Selection Modal */}
      {paySalaryTarget && (
        <div className={styles.modalBackdrop} onClick={() => setPaySalaryTarget(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h3>Pay Salary — {paySalaryTarget.staffName}</h3>
              <button
                type="button"
                className={styles.closeIconBtn}
                onClick={() => setPaySalaryTarget(null)}
              >
                <FiX size={18} />
              </button>
            </div>
            <form className={styles.modalForm} onSubmit={handleConfirmSalaryPayout}>
              <div style={{ padding: "8px 10px", background: "var(--bg-slate-50-2)", borderRadius: 6, fontSize: "0.85rem" }}>
                Net Payable for {dayjs(`${paySalaryTarget.monthKey}-01`).format("MMMM YYYY")}:{" "}
                <strong>{formatInr(paySalaryTarget.netPayable)}</strong>
              </div>

              <label>
                Payment Mode
                <select
                  value={salaryPayMode}
                  onChange={(e) => setSalaryPayMode(e.target.value)}
                >
                  <option value="Bank (NEFT/IMPS)">Bank (NEFT/IMPS)</option>
                  <option value="UPI">UPI</option>
                  <option value="Cheque">Cheque</option>
                  <option value="Cash">Cash</option>
                </select>
              </label>

              {isBankPaymentMode(salaryPayMode) && (
                <BankSelect
                  flowType="out"
                  label="Debit Salary From Bank"
                  value={salaryBankId}
                  amount={paySalaryTarget.netPayable}
                  onChange={(id, name) => {
                    setSalaryBankId(id);
                    setSalaryBankName(name);
                  }}
                />
              )}

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.secondaryActionBtn}
                  onClick={() => setPaySalaryTarget(null)}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.primaryActionBtn}>
                  <FiCheckCircle size={14} /> Confirm &amp; Mark Paid
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Salary Slip Modal */}
      {payslipRow && (
        <div className={styles.modalBackdrop} onClick={() => setPayslipRow(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h3>Salary Slip — {dayjs(`${payslipRow.monthKey}-01`).format("MMMM YYYY")}</h3>
              <button
                type="button"
                className={styles.closeIconBtn}
                onClick={() => setPayslipRow(null)}
              >
                <FiX size={18} />
              </button>
            </div>
            <div className={styles.payslipBody}>
              <div className={styles.payslipCompany}>
                <strong>WHEEL TRUCKERZ LOGISTICS</strong>
                <span>{payslipRow.branch}</span>
              </div>
              <div className={styles.payslipGrid}>
                <div><span>Employee:</span> <strong>{payslipRow.staffName}</strong></div>
                <div><span>Staff ID:</span> <strong>{payslipRow.staffId}</strong></div>
                <div><span>Department:</span> <strong>{payslipRow.department}</strong></div>
                <div><span>Paid Date:</span> <strong>{payslipRow.paidDate || "—"}</strong></div>
              </div>
              <table className={styles.payslipTable}>
                <tbody>
                  <tr><td>Gross Monthly Salary</td><td>{formatInr(payslipRow.grossSalary)}</td></tr>
                  <tr><td>LOP Deduction ({payslipRow.lopDays} days)</td><td>- {formatInr(payslipRow.lopDeduction)}</td></tr>
                  <tr><td>Advance Recovery</td><td>- {formatInr(payslipRow.advanceRecovery)}</td></tr>
                  <tr><td>PF / Statutory Deduction</td><td>- {formatInr(payslipRow.statutoryDeduction)}</td></tr>
                  <tr className={styles.payslipTotal}>
                    <td>Net Paid ({payslipRow.paymentMode})</td>
                    <td>{formatInr(payslipRow.netPayable)}</td>
                  </tr>
                </tbody>
              </table>
              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.primaryActionBtn}
                  onClick={() => window.print()}
                >
                  <FiPrinter size={14} /> Print Payslip
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PayrollTab;
