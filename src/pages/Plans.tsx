import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, CircleHelp, CreditCard, ListChecks, LockKeyhole, Sparkles } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { AuthSession } from "@/lib/auth";

interface PlansProps {
  session: AuthSession | null;
  onAuthenticated: (session: AuthSession) => void;
  onSignOut: () => void;
}

const plans = [
  {
    name: "Free",
    description: "A simple way to put your first property in front of buyers.",
    price: "₱0",
    features: ["1 active listing", "10 photos per property", "Standard visibility"],
  },
  {
    name: "Starter",
    description: "More room for independent listers building their portfolio.",
    price: "₱299",
    features: ["5 active listings", "15 photos per property", "Basic analytics", "Direct inquiries"],
  },
  {
    name: "Professional",
    description: "Advanced tools for agents ready to grow their presence.",
    price: "₱699",
    features: ["20 active listings", "20 photos per property", "2 featured listing credits", "Agent profile", "Listing analytics"],
  },
  {
    name: "Enterprise",
    description: "A capable workspace for agencies and growing property teams.",
    price: "₱1,499",
    features: ["50 active listings", "20 photos per property", "5 featured listing credits", "Agency profile", "Up to 3 agent accounts", "Lead management"],
  },
];

const comparison = [
  { feature: "Active listings", values: ["1", "5", "20", "50"] },
  { feature: "Photos per property", values: ["10", "15", "20", "20"] },
  { feature: "Featured listing credits", values: ["—", "—", "2", "5"] },
  { feature: "Profile", values: ["—", "—", "Agent", "Agency"] },
  { feature: "Team access", values: ["—", "—", "—", "Up to 3 agents"] },
];

const questions = [
  { question: "Can I list a property for free?", answer: "The Free plan is designed for one active listing with up to 10 photos. You can review it now; activation is coming soon." },
  { question: "Which plan is best for a growing agent?", answer: "Professional is designed for growing agents, with 20 active listings, an agent profile, and listing analytics." },
  { question: "Which subscription supports an agency team?", answer: "Enterprise is designed for agencies, with an agency profile and access for up to 3 agent accounts." },
  { question: "How do I choose a subscription?", answer: "Compare the listing capacity and features above, then review the plan that fits your needs. Activation is coming soon." },
];

const eyebrow = "text-xs font-extrabold uppercase tracking-[0.16em] text-[#009e91]";
const professionalPlan = plans[2];

const Plans = ({ session, onAuthenticated, onSignOut }: PlansProps) => {
  const [reviewOpen, setReviewOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(professionalPlan);
  const [focusedPlanName, setFocusedPlanName] = useState<string | null>(null);
  const reviewTrigger = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const sections = document.querySelectorAll<HTMLElement>("[data-plans-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const section = entry.target as HTMLElement;

          if (entry.isIntersecting) {
            section.classList.remove("plans-reveal-pending");
            section.classList.add("plans-reveal-visible");
          } else {
            section.classList.remove("plans-reveal-visible");
            section.classList.add("plans-reveal-pending");
          }
        });
      },
      { threshold: 0.12 },
    );

    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, []);

  const openReview = (button: HTMLButtonElement, plan: (typeof plans)[number]) => {
    reviewTrigger.current = button;
    setSelectedPlan(plan);
    setFocusedPlanName(plan.name);
    setReviewOpen(true);
  };

  const confirmReview = () => {
    setReviewOpen(false);
    toast.info("Payment is not connected", {
      description: "No selection was saved, no payment was made, and no subscription was activated.",
    });
  };

  return (
  <>
    <Helmet>
      <title>Plans for Listers | CasaFindPH</title>
      <meta name="description" content="Compare CasaFindPH plans for property listers, agents, and agencies." />
    </Helmet>
    <div className="min-h-screen bg-[#faf9f6] text-[#08232c]">
      <Header session={session} onAuthenticated={onAuthenticated} onSignOut={onSignOut} />
      <main className="pt-16 md:pt-20">
        <section data-plans-reveal className="relative flex min-h-[calc(100dvh-4rem)] items-center justify-center overflow-hidden px-4 py-14 text-center md:min-h-[calc(100dvh-5rem)] sm:py-24">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#def5ed_0%,_transparent_60%)]" />
          <div className="plans-hero-content relative mx-auto max-w-4xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d6e4e3] bg-white px-4 py-2 text-xs font-extrabold text-[#009e91] shadow-sm">
              <ListChecks className="h-4 w-4" /> CASAFIND FOR LISTERS
            </div>
            <h1 className="text-3xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
              More listings. More leads.<br /><span className="text-[#009e91]">One plan that fits.</span>
            </h1>
            <p className="mx-auto mt-7 max-w-2xl text-base leading-7 text-[#58717a] sm:text-lg">
              Showcase your properties, build your professional presence, and choose the tools that match your next stage of growth.
            </p>
            <ul className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-x-7 gap-y-3 text-sm font-semibold text-[#58717a]">
              {["Monthly billing", "Free plan available", "Built for Philippine listers"].map((item) => (
                <li key={item} className="flex items-center gap-2"><Check className="h-4 w-4 text-[#009e91]" />{item}</li>
              ))}
            </ul>
          </div>
        </section>

        <section data-plans-reveal className="mx-auto max-w-[1320px] px-4 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-16" aria-labelledby="plans-heading">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-5 sm:mb-12">
            <div>
              <p className={eyebrow}>Choose your subscription</p>
              <h2 id="plans-heading" className="mt-3 text-2xl font-extrabold sm:text-3xl lg:text-4xl">Start where you are. Grow from there.</h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-2xl border border-[#d2e0e0] bg-white px-4 py-3 text-sm font-semibold text-[#58717a]">
              <CreditCard className="h-4 w-4 text-[#009e91]" /> All paid plans billed monthly
            </div>
          </div>
          <div className="grid gap-x-6 gap-y-8 md:grid-cols-2 xl:grid-cols-4">
            {plans.map((plan) => {
              const recommended = plan.name === "Professional";
              const isFocused = focusedPlanName === plan.name;
              return (
                <article key={plan.name} className={`relative flex flex-col rounded-[26px] border p-6 shadow-[0_12px_38px_rgba(8,35,44,0.06)] transition-[border-color,box-shadow,ring-color] duration-300 md:min-h-[550px] ${recommended ? "border-[#00363e] bg-[#00363e] text-white shadow-[0_22px_48px_rgba(0,54,62,0.2)]" : "border-[#d2e0e0] bg-white"} ${isFocused ? "!border-[#00a99a] ring-2 ring-[#00a99a] ring-offset-2" : ""}`}>
                  {recommended && <div className="absolute -top-4 left-6 flex items-center gap-2 rounded-full bg-[#ff994e] px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#08232c]"><Sparkles className="h-3.5 w-3.5" /> Recommended</div>}
                  <h3 className="text-lg font-extrabold">{plan.name}</h3>
                  <p className={`mt-3 min-h-[64px] text-sm leading-6 ${recommended ? "text-[#bfdbd9]" : "text-[#58717a]"}`}>{plan.description}</p>
                  <p className="mt-6 flex flex-wrap items-baseline gap-1.5"><span className="text-4xl font-extrabold tracking-tight">{plan.price}</span><span className={`text-sm ${recommended ? "text-[#bfdbd9]" : "text-[#58717a]"}`}>{plan.name === "Free" ? "no monthly fee" : "/month"}</span></p>
                  <div className={`my-7 border-t ${recommended ? "border-white/15" : "border-[#d2e0e0]"}`} />
                  <ul className="space-y-4 text-sm">
                    {plan.features.map((feature) => <li key={feature} className="flex items-start gap-3"><span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${recommended ? "bg-[#15565b] text-[#d8f5ee]" : "bg-[#dcf4ee] text-[#009e91]"}`}><Check className="h-3.5 w-3.5" /></span>{feature}</li>)}
                  </ul>
                  <button type="button" onClick={(event) => openReview(event.currentTarget, plan)} className={`mt-auto flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#009e91] ${recommended ? "bg-[#ff994e] text-[#08232c]" : "bg-[#08232c] text-white"}`}>
                    {plan.name === "Free" ? "Choose Free" : "Choose plan"} <ArrowRight className="h-4 w-4" />
                  </button>
                  <p className={`mt-2 text-center text-xs ${recommended ? "text-[#bfdbd9]" : "text-[#58717a]"}`}>Review only; activation coming soon</p>
                </article>
              );
            })}
          </div>
          <p className="mt-5 text-center text-xs text-[#58717a]">Prices are in Philippine pesos. Subscription activation is coming soon.</p>
        </section>

        <section data-plans-reveal className="border-y border-[#d2e0e0] bg-white px-4 py-16 sm:px-8 sm:py-20 lg:py-24" aria-labelledby="compare-heading">
          <div className="mx-auto max-w-[1100px]">
            <div className="mb-10 text-center">
              <p className={eyebrow}>Side by side</p>
              <h2 id="compare-heading" className="mt-3 text-3xl font-extrabold sm:text-4xl">Compare your room to grow</h2>
              <p className="mt-4 text-[#58717a]">A quick look at the capacity and workspace features in each subscription.</p>
            </div>
            <div className="overflow-x-auto rounded-[24px] border border-[#d2e0e0] bg-[#faf9f6] shadow-sm" tabIndex={0} role="region" aria-label="Plan comparison, scroll horizontally to see all plans">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead><tr className="border-b border-[#d2e0e0]"><th scope="col" className="px-6 py-5 text-xs uppercase text-[#58717a]">Plan feature</th>{plans.map((plan) => <th key={plan.name} scope="col" className="px-6 py-5 font-extrabold">{plan.name}{plan.name === "Professional" && <Sparkles className="ml-1 inline h-4 w-4 text-[#ff994e]" />}</th>)}</tr></thead>
                <tbody>{comparison.map((row) => <tr key={row.feature} className="border-b border-[#d2e0e0] last:border-0"><th scope="row" className="px-6 py-5 font-semibold text-[#58717a]">{row.feature}</th>{row.values.map((value, index) => <td key={plans[index].name} className="px-6 py-5 font-bold">{value}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <p className="mt-5 text-xs leading-5 text-[#58717a]">A dash means the feature is not listed for that plan. See the plan cards above for each subscription’s complete feature list.</p>
          </div>
        </section>

        <section data-plans-reveal className="mx-auto max-w-[1100px] px-4 pb-24 pt-16 sm:px-8 sm:pb-28 sm:pt-20 lg:pt-24" aria-labelledby="faq-heading">
          <div className="grid gap-10 md:grid-cols-2 md:gap-16">
            <div>
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-full bg-[#dcf4ee] text-[#009e91]"><CircleHelp className="h-5 w-5" /></div>
              <p className={eyebrow}>Good to know</p>
              <h2 id="faq-heading" className="mt-3 max-w-xs text-3xl font-extrabold sm:text-4xl">A few common questions</h2>
              <p className="mt-5 max-w-sm leading-7 text-[#58717a]">Everything you need to choose the right listing subscription for your business.</p>
            </div>
            <Accordion type="single" collapsible className="rounded-[24px] border border-[#d2e0e0] bg-white px-6 shadow-sm">
              {questions.map((item, index) => <AccordionItem key={item.question} value={`question-${index}`} className="border-[#d2e0e0] last:border-0"><AccordionTrigger className="py-6 text-left text-sm font-extrabold hover:no-underline">{item.question}</AccordionTrigger><AccordionContent className="leading-6 text-[#58717a]">{item.answer}</AccordionContent></AccordionItem>)}
            </Accordion>
          </div>
          <div className="mt-16 flex flex-col gap-8 rounded-[24px] bg-[#00363e] p-6 text-white shadow-[0_22px_48px_rgba(0,54,62,0.2)] sm:mt-20 sm:p-12 md:mt-24 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#ff994e]">My recommendation</p>
              <h2 className="mt-4 text-3xl font-extrabold">Give your listings the Professional advantage.</h2>
              <p className="mt-4 leading-7 text-[#bfdbd9]">More properties, richer profiles, and the insights to understand your listing performance.</p>
            </div>
            <div className="shrink-0 text-center"><button type="button" onClick={(event) => openReview(event.currentTarget, professionalPlan)} className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#ff994e] px-6 py-4 text-sm font-bold text-[#08232c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Choose Professional <ArrowRight className="h-4 w-4" /></button><p className="mt-2 text-xs text-[#bfdbd9]">Review only; activation coming soon</p></div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
    <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[540px] gap-0 overflow-y-auto rounded-xl border-[#d2e0e0] bg-[#faf9f6] p-0 text-[#08232c]"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          reviewTrigger.current?.focus();
        }}
      >
        <div className="border-b border-[#d2e0e0] px-6 py-7 pr-12 sm:px-8">
          <p className={eyebrow}>Review your plan</p>
          <DialogTitle className="mt-3 text-2xl font-extrabold">CasaFind {selectedPlan.name}</DialogTitle>
          <DialogDescription className="mt-4 leading-6 text-[#58717a]">Confirm the details below before continuing.</DialogDescription>
        </div>
        <div className="space-y-6 p-6 sm:px-8 sm:pb-8">
          <div className="flex items-end justify-between rounded-[20px] bg-[#ddf5ee] p-5 text-[#007e75]">
            <div><p className="text-xs font-bold uppercase">Monthly total</p><p className="mt-1 text-3xl font-extrabold text-[#00594f]">{selectedPlan.price}</p></div>
            <span className="pb-1 text-sm font-semibold">{selectedPlan.name === "Free" ? "no monthly fee" : "per month"}</span>
          </div>
          <ul className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
            {selectedPlan.features.map((feature) => <li key={feature} className="flex items-start gap-3"><Check className="h-4 w-4 shrink-0 text-[#009e91]" />{feature}</li>)}
          </ul>
          <div className="flex items-start gap-3 rounded-2xl border border-[#d2e0e0] p-4 text-xs leading-5 text-[#58717a]">
            <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-[#009e91]" />
            <p>Payment collection is not connected yet. Confirming this plan does not charge you, save your selection, or activate a subscription.</p>
          </div>
          <div className="space-y-3">
            <button type="button" onClick={confirmReview} className="flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl bg-[#009e91] px-5 py-3 text-sm font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#009e91]">Confirm plan selection <ArrowRight className="h-4 w-4" /></button>
            <DialogClose asChild><button type="button" className="w-full rounded-lg py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#009e91]">Back to all plans</button></DialogClose>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </>
  );
};

export default Plans;