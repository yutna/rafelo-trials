# frozen_string_literal: true

RafeloTrials::Billing::Engine.routes.draw do
  resources :invoices, only: %i[index]
  post "invoices/export", to: "invoices#export", as: :export_invoices
  get "invoices/exports/:id", to: "invoices_exports#show", as: :invoice_export
  root to: "invoices#index"
end
