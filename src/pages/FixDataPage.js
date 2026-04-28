import Layout from "../components/Layout";
import FixData from "../components/FixData";

function FixDataPage() {
  return (
    <Layout>
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.22em] text-amber-600 dark:text-amber-400">
            Demo Utility
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Fix Data for Current User
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-400">
            Use this temporary page to relink existing attendance and marks documents to the
            currently signed-in user for testing the student dashboard.
          </p>
        </div>

        <FixData />
      </div>
    </Layout>
  );
}

export default FixDataPage;
