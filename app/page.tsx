"use client"

import { useState } from 'react'
import { Navbar } from '@/components/navbar'
import { UrgencyStrip } from '@/components/urgency-strip'
import { Hero } from '@/components/hero'
import { LogosStrip } from '@/components/logos-strip'
import { WhySection } from '@/components/why-section'
import { FeaturesSection } from '@/components/features-section'
import { CTASection } from '@/components/cta-section'
import { Footer } from '@/components/footer'
import { WaitlistModal } from '@/components/waitlist-modal'

export default function Home() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const spotsLeft = 23

  const openModal = () => setIsModalOpen(true)
  const closeModal = () => setIsModalOpen(false)

  return (
    <>
      <Navbar onOpenModal={openModal} />
      <UrgencyStrip spotsLeft={spotsLeft} />
      <main>
        <Hero onOpenModal={openModal} />
        <LogosStrip />
        <WhySection />
        <FeaturesSection />
        <CTASection onOpenModal={openModal} />
      </main>
      <Footer />
      <WaitlistModal 
        isOpen={isModalOpen} 
        onClose={closeModal} 
        spotsLeft={spotsLeft}
      />
    </>
  )
}
