import React from 'react';
import InvoiceForm from './components/InvoiceForm';

export default function App() {
    return (
        <main className="app-shell">
            <section className="hero-card">
                <div className="hero-copy">
                    <span className="eyebrow">Professional invoices for every client</span>
                    <h1>Create invoices that look polished and help you get paid faster.</h1>
                    <p>Give your customers a clear, trustworthy billing experience with invoices that are easy to review, easy to pay, and built to support your business.</p>
                    <div className="hero-badges">
                        <span>Clear and professional</span>
                        <span>Fast for customers to review</span>
                        <span>Built to support quick payments</span>
                    </div>
                </div>
            </section>

            <section className="content-card">
                <InvoiceForm />
            </section>
        </main>
    );
}
