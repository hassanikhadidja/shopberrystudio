"use client";

import type { ReactNode } from "react";
import { useBerry } from "../store";

function LegalTopBar({ title }: { title: string }) {
  const { back } = useBerry();
  return (
    <div className="topbar">
      <button className="backb" type="button" aria-label="Back" onClick={back}>
        <span aria-hidden="true">‹</span>
      </button>
      <h1>{title}</h1>
      <span />
    </div>
  );
}

function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rv" style={{ marginTop: 14 }}>
      <h2 style={{ margin: "0 0 8px", fontSize: 18 }}>{title}</h2>
      <div style={{ color: "var(--mut)", fontSize: 15, lineHeight: 1.55 }}>{children}</div>
    </section>
  );
}

export function TermsScreen() {
  return (
    <>
      <LegalTopBar title="Terms of Use" />
      <p style={{ color: "var(--mut)", marginTop: 8 }}>Last updated: November 25, 2026</p>
      <p>
        Welcome to Berry Studio. These Terms of Use explain how you may browse, buy, and use our digital
        printables and other creative products.
      </p>
      <LegalSection title="1. Who we are">
        <p style={{ margin: 0 }}>
          Berry Studio is a creative marketplace for digital downloads such as coloring pages, worksheets,
          and related printables. By using this site, you agree to these terms.
        </p>
      </LegalSection>
      <LegalSection title="2. Accounts">
        <p style={{ margin: 0 }}>
          You are responsible for keeping your login details safe and for activity under your account. Provide
          accurate information when you sign up, and tell us if you think someone else is using your account.
        </p>
      </LegalSection>
      <LegalSection title="3. Orders and payments">
        <p style={{ margin: 0 }}>
          Prices are shown before you check out. Payments are processed by Paddle, our merchant of record.
          When you place an order, you agree to pay the listed amount through Paddle Checkout. Digital products
          are usually available for download as soon as payment is confirmed.
        </p>
      </LegalSection>
      <LegalSection title="4. License for digital products">
        <p style={{ margin: "0 0 10px" }}>
          Unless a product says otherwise, your purchase gives you a personal, non-transferable license to
          download and print the files for personal use.
        </p>
        <p style={{ margin: 0 }}>
          You may not resell, share, redistribute, or claim the files as your own design without written
          permission from Berry Studio.
        </p>
      </LegalSection>
      <LegalSection title="5. Returns">
        <p style={{ margin: 0 }}>
          Because digital files can be downloaded instantly, refunds are limited. If a file is damaged,
          incomplete, or not as described, contact support and we will help with a replacement or another
          fair solution.
        </p>
      </LegalSection>
      <LegalSection title="6. Acceptable use">
        <p style={{ margin: 0 }}>
          Do not misuse the site, attempt unauthorized access, upload harmful content, or use Berry Studio in
          a way that breaks the law or harms other customers.
        </p>
      </LegalSection>
      <LegalSection title="7. Changes">
        <p style={{ margin: 0 }}>
          We may update these terms from time to time. The date at the top shows when they were last changed.
          Continued use of Berry Studio after an update means you accept the revised terms.
        </p>
      </LegalSection>
      <LegalSection title="8. Contact">
        <p style={{ margin: 0 }}>
          Questions about these terms? Write to us from Help and support, or email{" "}
          <a href="mailto:support@berrystudio.example" style={{ color: "var(--acc)", fontWeight: 600 }}>
            support@berrystudio.example
          </a>
          .
        </p>
      </LegalSection>
      <p style={{ marginTop: 18 }}>
        Also read our{" "}
        <a href="#privacy" style={{ color: "var(--acc)", fontWeight: 600 }}>
          Privacy Policy
        </a>
        .
      </p>
    </>
  );
}

export function PrivacyScreen() {
  return (
    <>
      <LegalTopBar title="Privacy Policy" />
      <p style={{ color: "var(--mut)", marginTop: 8 }}>Last updated: November 25, 2026</p>
      <p>
        This Privacy Policy explains what information Berry Studio collects, how we use it, and the choices you
        have.
      </p>
      <LegalSection title="1. Information we collect">
        <p style={{ margin: "0 0 10px" }}>We may collect:</p>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li>Account details such as name, email, and password (stored securely)</li>
          <li>Order and download history</li>
          <li>Messages you send to support</li>
          <li>Reviews and photos you choose to submit</li>
          <li>Basic device and usage data needed to keep the site working</li>
        </ul>
      </LegalSection>
      <LegalSection title="2. How we use information">
        <p style={{ margin: 0 }}>
          We use your information to create your account, process orders, deliver digital files, answer
          support requests, improve the shop, and send deal or order emails when you allow notifications.
        </p>
      </LegalSection>
      <LegalSection title="3. Sharing">
        <p style={{ margin: 0 }}>
          We do not sell your personal information. We may share limited data with service providers who help
          us run payments, email, or hosting, and only as needed to provide Berry Studio. We may also disclose
          information if the law requires it.
        </p>
      </LegalSection>
      <LegalSection title="4. Cookies and local storage">
        <p style={{ margin: 0 }}>
          This demo store keeps cart, favorites, and account data in your browser so your session can continue.
          You can clear that data from your browser settings at any time.
        </p>
      </LegalSection>
      <LegalSection title="5. Data retention">
        <p style={{ margin: 0 }}>
          We keep account and order information for as long as needed to provide the service and meet legal
          requirements. You can ask us to delete your account data, subject to records we must keep for
          purchases and security.
        </p>
      </LegalSection>
      <LegalSection title="6. Your choices">
        <p style={{ margin: 0 }}>
          You can update notification preferences, request access to your information, or ask us to correct or
          delete it through Help and support.
        </p>
      </LegalSection>
      <LegalSection title="7. Children">
        <p style={{ margin: 0 }}>
          Berry Studio sells products for kids, but accounts should be created by adults. We do not knowingly
          collect personal information from children under 13 without a parent or guardian.
        </p>
      </LegalSection>
      <LegalSection title="8. Contact">
        <p style={{ margin: 0 }}>
          Privacy questions? Contact{" "}
          <a href="mailto:privacy@berrystudio.example" style={{ color: "var(--acc)", fontWeight: 600 }}>
            privacy@berrystudio.example
          </a>{" "}
          or use Help and support in your account.
        </p>
      </LegalSection>
      <p style={{ marginTop: 18 }}>
        Also read our{" "}
        <a href="#terms" style={{ color: "var(--acc)", fontWeight: 600 }}>
          Terms of Use
        </a>
        .
      </p>
    </>
  );
}
