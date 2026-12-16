import React, { useState } from "react";
import Swal from "sweetalert2";
import { FiShield, FiRotateCcw, FiPlus, FiTrash2, FiX } from "react-icons/fi";
import {
  DEFAULT_ROLES,
  PERMISSION_MODULES,
  createCustomRole,
  deleteCustomRole,
  getRolePermissions,
  getRoles,
  resetRolePermissions,
  updateRolePermission,
} from "../staffStore";
import styles from "../Staff.module.css";

const ACTIONS = [
  { key: "view", label: "View" },
  { key: "create", label: "Create" },
  { key: "edit", label: "Edit" },
  { key: "approve", label: "Approve / Delete" },
];

const RoleMatrixTab = () => {
  const [roles, setRoles] = useState(() => getRoles());
  const [selectedRole, setSelectedRole] = useState("Branch Manager");
  const [matrix, setMatrix] = useState(() => getRolePermissions());
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [copyFrom, setCopyFrom] = useState("Dispatcher");
  const [formError, setFormError] = useState("");

  const handleToggle = (moduleKey, actionKey, checked) => {
    const updated = updateRolePermission(selectedRole, moduleKey, actionKey, checked);
    setMatrix(updated);
  };

  const handleCreateRole = (e) => {
    e.preventDefault();
    const res = createCustomRole(newRoleName, copyFrom);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setMatrix(res.matrix);
    setRoles(res.roles);
    setSelectedRole(res.roleName);
    setNewRoleName("");
    setFormError("");
    setShowCreateModal(false);
    Swal.fire({
      icon: "success",
      title: "Role Created",
      text: `Custom role "${res.roleName}" is ready. Configure its module permissions below.`,
      confirmButtonColor: "var(--fg-sky-700)",
      timer: 1800,
      showConfirmButton: false,
    });
  };

  const handleDeleteRole = (e, roleName) => {
    e.stopPropagation();
    const res = deleteCustomRole(roleName);
    if (!res.ok) {
      Swal.fire({
        icon: "warning",
        title: "Cannot Delete Role",
        text: res.error,
        confirmButtonColor: "var(--fg-sky-700)",
      });
      return;
    }
    setMatrix(res.matrix);
    setRoles(res.roles);
    if (selectedRole === roleName) {
      setSelectedRole(res.roles[0] || "Branch Manager");
    }
    Swal.fire({
      icon: "success",
      title: "Role Removed",
      text: `Deleted custom role "${roleName}".`,
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const handleReset = () => {
    const reset = resetRolePermissions();
    setMatrix(reset);
    setRoles(getRoles());
    if (!DEFAULT_ROLES.includes(selectedRole)) {
      setSelectedRole("Branch Manager");
    }
    Swal.fire({
      icon: "info",
      title: "Permissions Reset",
      text: "Restored default TMS role permissions.",
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const rolePerms = matrix[selectedRole] || {};

  return (
    <div className={styles.tabSection}>
      <div className={styles.toolbarCard}>
        <div className={styles.rolePillRow}>
          {roles.map((role) => {
            const isCustom = !DEFAULT_ROLES.includes(role);
            return (
              <div key={role} className={styles.rolePillWrap}>
                <button
                  type="button"
                  className={`${styles.rolePill} ${
                    selectedRole === role ? styles.rolePillActive : ""
                  }`}
                  onClick={() => setSelectedRole(role)}
                >
                  <FiShield size={13} /> {role}
                </button>
                {isCustom && (
                  <button
                    type="button"
                    className={styles.roleDeleteBtn}
                    title={`Delete custom role ${role}`}
                    onClick={(e) => handleDeleteRole(e, role)}
                  >
                    <FiTrash2 size={12} />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className={styles.toolbarRight}>
          <button
            type="button"
            className={styles.primaryActionBtn}
            onClick={() => {
              setFormError("");
              setShowCreateModal(true);
            }}
          >
            <FiPlus size={14} /> Create New Role
          </button>
          <button
            type="button"
            className={styles.secondaryActionBtn}
            onClick={handleReset}
          >
            <FiRotateCcw size={14} /> Reset Defaults
          </button>
        </div>
      </div>

      <div className={styles.matrixCard}>
        <div className={styles.matrixHeader}>
          <h4>Module Access Matrix — {selectedRole}</h4>
          <span>
            {selectedRole === "Super Admin"
              ? "Super Admin always has full access"
              : "Changes save automatically & custom roles appear in Staff Add/Edit"}
          </span>
        </div>

        <div className={styles.matrixTableWrap}>
          <table className={styles.matrixTable}>
            <thead>
              <tr>
                <th>TMS Module</th>
                {ACTIONS.map((a) => (
                  <th key={a.key} style={{ textAlign: "center" }}>
                    {a.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_MODULES.map((mod) => {
                const modPerm = rolePerms[mod.key] || {};
                return (
                  <tr key={mod.key}>
                    <td className={styles.matrixModName}>{mod.label}</td>
                    {ACTIONS.map((act) => (
                      <td key={act.key} style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          checked={Boolean(modPerm[act.key])}
                          disabled={selectedRole === "Super Admin"}
                          onChange={(e) =>
                            handleToggle(mod.key, act.key, e.target.checked)
                          }
                          className={styles.matrixCheck}
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateModal && (
        <div className={styles.modalBackdrop} onClick={() => setShowCreateModal(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h3>Create Custom ERP Role</h3>
              <button
                type="button"
                className={styles.closeIconBtn}
                onClick={() => setShowCreateModal(false)}
              >
                <FiX size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateRole} className={styles.modalForm}>
              <label>
                Role Name *
                <input
                  type="text"
                  required
                  value={newRoleName}
                  onChange={(e) => {
                    setNewRoleName(e.target.value);
                    setFormError("");
                  }}
                  placeholder="e.g. POD Executive, Fleet Coordinator, Regional Lead"
                />
              </label>

              <label>
                Copy Initial Permissions From
                <select
                  value={copyFrom}
                  onChange={(e) => setCopyFrom(e.target.value)}
                >
                  <option value="">Blank (No Permissions)</option>
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>

              {formError && <span className={styles.fieldError}>{formError}</span>}

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.secondaryActionBtn}
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.primaryActionBtn}>
                  <FiPlus size={14} /> Create Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoleMatrixTab;
