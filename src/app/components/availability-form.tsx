"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { properties, type PropertySlug } from "@/app/lib/hotel-data";

const DEOGHAR_SWIFTBOOK_PROPERTY_ID = "903MjEIxmh8DXWLK8pOBJ0pi495jLO2hWwTXHVJkJGSe4DkaC881MTc=";

type AvailabilityFormProps = {
  initialProperty?: PropertySlug;
  showDestination?: boolean;
};

export function AvailabilityForm({
  initialProperty = "deoghar",
  showDestination = true,
}: AvailabilityFormProps) {
  const [property, setProperty] = useState(initialProperty);
  const [shouldLoadDeogharWidget, setShouldLoadDeogharWidget] = useState(
    initialProperty === "deoghar",
  );
  const [widgetReady, setWidgetReady] = useState(false);
  const [providerError, setProviderError] = useState(false);
  const widgetRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const widget = widgetRef.current;
    if (!widget || !shouldLoadDeogharWidget) return;

    const markReady = () => {
      if (!widget.querySelector(".MbsSearchWidget")) return false;
      setWidgetReady(true);
      setProviderError(false);
      return true;
    };

    if (markReady()) return;

    const observer = new MutationObserver(() => {
      if (markReady()) window.clearTimeout(timeout);
    });
    observer.observe(widget, { childList: true, subtree: true });

    const timeout = window.setTimeout(() => {
      if (!markReady()) setProviderError(true);
      observer.disconnect();
    }, 25000);

    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, [shouldLoadDeogharWidget]);

  function changeProperty(value: string) {
    const nextProperty: PropertySlug = value === "buxar" ? "buxar" : "deoghar";
    setProperty(nextProperty);
    if (nextProperty === "deoghar") setShouldLoadDeogharWidget(true);
  }

  return (
    <div className="availability-form">
      {showDestination && (
        <div className="availability-property">
          <label htmlFor="availability-property">Your destination</label>
          <select
            id="availability-property"
            value={property}
            onChange={(event) => changeProperty(event.target.value)}
          >
            <option value="deoghar">The Vaishnavi Deoghar</option>
            <option value="buxar">The Vaishnavi Buxar</option>
          </select>
        </div>
      )}

      {property === "deoghar" ? (
        <>
          <section
            className="swiftbook-frame"
            ref={widgetRef}
            aria-labelledby="deoghar-booking-heading"
            hidden={property !== "deoghar"}
          >
            <div className="swiftbook-frame__heading">
              <div>
                <p className="eyebrow gold">LIVE AVAILABILITY</p>
                <h3 id="deoghar-booking-heading">Choose your dates</h3>
              </div>
              <span className="swiftbook-secure">Secure booking</span>
            </div>

            {!widgetReady && !providerError && (
              <p className="swiftbook-status" role="status" aria-live="polite">
                <span className="swiftbook-loader" aria-hidden="true" />
                Connecting to live dates and room availability…
              </p>
            )}

            {providerError ? (
              <p className="swiftbook-error" role="alert">
                Live availability could not be loaded. Please call{" "}
                <a href={`tel:${properties.deoghar.phone.replaceAll(" ", "")}`}>
                  {properties.deoghar.phone}
                </a>{" "}
                and our team will help you with your dates.
              </p>
            ) : (
              <>
                {/* <Script
                  id="propInfo"
                  src="https://www.swiftbook.io/plugin/js/booking-service.min.js"
                  strategy="afterInteractive"
                  onError={() => setProviderError(true)}
                  {...{
                    propertyid: DEOGHAR_SWIFTBOOK_PROPERTY_ID,
                    "cal-rendererId": "quickbook-widget",
                    JDRN: "Y",
                  }}
                />
                <div id="quickbook-widget" aria-label="Deoghar live booking engine" /> */}
              </>
            )}
          </section>
        </>
      ) : (
        <div className="buxar-booking">
          <p className="eyebrow gold">PERSONAL RESERVATIONS</p>
          <h3>Speak with our Buxar team</h3>
          <p>
            Online availability is not connected for Buxar yet. Call us to check your dates,
            room options, and rates.
          </p>
          <a className="gold-button" href={`tel:${properties.buxar.phone.replaceAll(" ", "")}`}>
            Call {properties.buxar.phone} <span aria-hidden="true">↗</span>
          </a>
        </div>
      )}
    </div>
  );
}
