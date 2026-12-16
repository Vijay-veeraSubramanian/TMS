import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "../components/Header/Header";
import Sidebar from "../components/Sidebar/Sidebar";
import Footer from "../components/Footer/Footer";
import styles from "./MainLayout.module.css";

/**
 * MainLayout
 * Reusable application shell: Header (top, sticky) + Sidebar (left,
 * collapsible) + scrollable content area (routed pages) + Footer.
 * Every authenticated page renders inside this layout via <Outlet />.
 */
const MainLayout = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const toggleSidebar = () => setSidebarCollapsed((prev) => !prev);

  return (
    <div className={styles.appShell}>
      <Header onToggleSidebar={toggleSidebar} />

      <div className={styles.body}>
        <Sidebar collapsed={sidebarCollapsed} />

        <div className={styles.contentWrapper}>
          <main className={styles.content}>
            <Outlet />
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
};

export default MainLayout;
