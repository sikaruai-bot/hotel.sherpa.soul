import React, { Suspense } from "react";
import Navbar from "../Navbar";
import Footer from "../Footer";

const Layout = ({ children }) => {
  return (
    <>
      <Navbar />
      <main id="main-content">{children}</main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </>
  );
};

export default Layout;
