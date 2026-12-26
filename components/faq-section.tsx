"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"

const faqs = [
  {
    question: "Have you swum in all of them?",
    answer: "No, and we'd be suspicious of anyone who says they have. We're working on it. Until then, every listing is checked against the hotel's own information, the travel press and what guests say after they've dried off."
  },
  {
    question: "Can a hotel pay to be ranked?",
    answer: "No. Hotels can advertise with us, and anything paid is labeled, but the order isn't for sale."
  },
  {
    question: "How often do the rankings change?",
    answer: "We review them every season, add pools as they open or earn their place, and recheck closures and reopening dates through the year. Each pool page shows the months it's at its best."
  },
  {
    question: "Can I swim there without staying the night?",
    answer: "Sometimes. Most of these pools are for hotel guests, though some hotels sell day passes or open the pool to diners. Ask the hotel before you pack the goggles."
  },
  {
    question: "How do you decide if a pool is good for kids?",
    answer: "We go by what the hotel says about its age rules and family pools. Where we aren't sure, the page tells you to ask rather than letting you find out on arrival, with a six-year-old in armbands."
  },
  {
    question: "Can I submit a pool?",
    answer: "Please do! Hotels, travelers and strong-willed regulars are all welcome. Use Submit a pool at the bottom of any page and we'll judge it like the rest."
  }
]

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <section id="faq" className="px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <h2 className="mb-8 font-[family-name:var(--font-display)] text-4xl font-medium leading-none tracking-[-0.04em] text-foreground sm:text-6xl">Fair questions</h2>

        <div className="space-y-3">
          {faqs.map((faq, index) => (
            <div 
              key={index}
              className="bg-card rounded-2xl border border-border overflow-hidden"
            >
              <button
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                className="w-full flex items-center justify-between p-5 text-left hover:bg-secondary/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                aria-expanded={openIndex === index}
              >
                <span className="font-semibold text-foreground pr-4 text-left">{faq.question}</span>
                <ChevronDown 
                  className={`w-5 h-5 text-muted-foreground flex-shrink-0 transition-transform ${
                    openIndex === index ? 'rotate-180' : ''
                  }`} 
                />
              </button>
              {openIndex === index && (
                <div className="px-5 pb-5">
                  <p className="text-muted-foreground leading-relaxed">{faq.answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
