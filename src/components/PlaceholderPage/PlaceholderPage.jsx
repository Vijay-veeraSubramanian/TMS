import React from "react";
import PageTitle from "../PageTitle/PageTitle";
import Card from "../Card/Card";
import EmptyState from "../EmptyState/EmptyState";

/**
 * PlaceholderPage
 * Temporary page shell used for modules that are scheduled to be
 * built out in a later development step. Keeps routing functional
 * while each feature module (Trips, Vehicles, Invoices, etc.) is
 * developed one at a time.
 *
 * Props:
 * - title: page heading
 * - subtitle: short description of the module
 */
const PlaceholderPage = ({ title, subtitle }) => {
  return (
    <div>
      <PageTitle title={title} subtitle={subtitle} />
      <Card>
        <EmptyState
          title={`${title} module coming soon`}
          message="This module will be built out in the next development step."
        />
      </Card>
    </div>
  );
};

export default PlaceholderPage;
