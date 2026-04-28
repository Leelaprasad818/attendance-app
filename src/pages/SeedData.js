import Layout from "../components/Layout";
import SeedData from "../components/SeedData";

function SeedSamplePage() {
  return (
    <Layout>
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.22em] text-emerald-600 dark:text-emerald-400">
            Data Seeder
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Generate sample class data
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-400">
            This temporary staff-only page hosts a simple UI button that inserts sample students,
            attendance, and marks directly into Firestore using your existing app config.
          </p>
        </div>

        <SeedData />
      </div>
    </Layout>
  );
}

export default SeedSamplePage;
