import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  FiGrid,
  FiTruck,
  FiUsers,
  FiDollarSign,
  FiFileText,
  FiBookOpen,
  FiBarChart2,
  FiSettings,
  FiLogOut,
  FiChevronDown,
  FiChevronRight,
  FiMap,
  FiUserCheck,
  FiBriefcase,
} from "react-icons/fi";

import styles from "./Sidebar.module.css";

const NAV_SECTIONS = [
  {
    title: "TRIP OPERATIONS",
    items: [
      {
        label: "LR / Bilty",
        icon: FiFileText,
        path: "/lr",
      },
      {
        label: "Trip Management",
        icon: FiTruck,
        path: "/trips/fleet",
      },
      {
        label: "Invoices",
        icon: FiBriefcase,
        path: "/invoices",
      },
      {
        label: "Expenses",
        icon: FiDollarSign,
        path: "/tripexpenses",

        // children: [
        //   { label: "Truck Expenses", path: "/truckexpenses" },
          // { label: "Trip Expenses", path: "/tripexpenses" },
          // { label: "Other Expenses", path: "/otherexpenses" },
        // ],
      },
      {
        label: "Accounting",
        icon: FiBookOpen,
        path: "/accounting",
      },
    ],
  },

  {
    title: "FLEET & PARTNERS",
    items: [
      {
        label: "Own Vehicles",
        icon: FiTruck,
        children: [
          {
            label: "Vehicle Details",
            path: "/vehicles",
          },
          {
            label: "Driver Details",
            path: "/drivers",
          },
        ],
      },
      {
        label: "Parties & Vendors",
        icon: FiUsers,
        path: "/addcustomervendor",
      },
      {
        label: "Vehicle Availability",
        icon: FiMap,
        path: "/vehicle-availability",
      },
    ],
  },

  {
    title: "ADMINISTRATION",
    items: [
      {
        label: "Staff Management",
        icon: FiUserCheck,
        path: "/staff",
      },
    ],
  },
];

const BOTTOM_ITEMS = [
  {
    label: "Reports",
    icon: FiBarChart2,
    path: "/reports",
  },
  {
    label: "Settings",
    icon: FiSettings,
    path: "/settings",
  },
];

const Sidebar = ({ collapsed = false }) => {
  const [openMenu, setOpenMenu] = useState(null);

  const toggleMenu = (label) => {
    setOpenMenu((prev) => (prev === label ? null : label));
  };

  return (
    <aside
      className={`${styles.sidebar} ${
        collapsed ? styles.collapsed : ""
      }`}
    >
      <nav className={styles.nav}>
        {/* MAIN NAVIGATION */}
        <ul className={styles.mainNav}>
          {/* DASHBOARD */}
          <li>
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `${styles.menuItem} ${
                  isActive ? styles.active : ""
                }`
              }
            >
              <span className={styles.menuIcon}>
                <FiGrid size={18} />
              </span>

              <span className={styles.menuLabel}>
                Dashboard
              </span>
            </NavLink>
          </li>

          {/* SECTIONS */}
          {NAV_SECTIONS.map((section) => (
            <li
              key={section.title}
              className={styles.section}
            >
              {!collapsed && (
                <div className={styles.sectionTitle}>
                  {section.title}
                </div>
              )}

              <ul className={styles.sectionItems}>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const hasChildren = Boolean(item.children);
                  const isOpen = openMenu === item.label;

                  if (hasChildren) {
                    return (
                      <li
                        key={item.label}
                        className={styles.menuGroup}
                      >
                        <button
                          type="button"
                          className={styles.menuItem}
                          onClick={() =>
                            toggleMenu(item.label)
                          }
                        >
                          <span className={styles.menuIcon}>
                            <Icon size={18} />
                          </span>

                          <span className={styles.menuLabel}>
                            {item.label}
                          </span>

                          {!collapsed && (
                            <span className={styles.chevron}>
                              {isOpen ? (
                                <FiChevronDown size={14} />
                              ) : (
                                <FiChevronRight size={14} />
                              )}
                            </span>
                          )}
                        </button>

                        {isOpen && !collapsed && (
                          <ul className={styles.subMenu}>
                            {item.children.map((child) => (
                              <li key={child.path}>
                                <NavLink
                                  to={child.path}
                                  className={({ isActive }) =>
                                    `${styles.subMenuItem} ${
                                      isActive
                                        ? styles.active
                                        : ""
                                    }`
                                  }
                                >
                                  {child.label}
                                </NavLink>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  }

                  return (
                    <li key={item.label}>
                      <NavLink
                        to={item.path}
                        className={({ isActive }) =>
                          `${styles.menuItem} ${
                            isActive ? styles.active : ""
                          }`
                        }
                      >
                        <span className={styles.menuIcon}>
                          <Icon size={18} />
                        </span>

                        <span className={styles.menuLabel}>
                          {item.label}
                        </span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}

          {/* SYSTEM */}
          {!collapsed && (
            <li className={styles.section}>
              <div className={styles.sectionTitle}>
                SYSTEM
              </div>
            </li>
          )}

          {BOTTOM_ITEMS.map((item) => {
            const Icon = item.icon;

            return (
              <li key={item.label}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `${styles.menuItem} ${
                      isActive ? styles.active : ""
                    }`
                  }
                >
                  <span className={styles.menuIcon}>
                    <Icon size={18} />
                  </span>

                  <span className={styles.menuLabel}>
                    {item.label}
                  </span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* LOGOUT */}
      <div className={styles.sidebarFooter}>
        <button
          type="button"
          className={styles.menuItem}
        >
          <span className={styles.menuIcon}>
            <FiLogOut size={18} />
          </span>

          <span className={styles.menuLabel}>
            Logout
          </span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;