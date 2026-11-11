ALTER TABLE widget
  ADD CONSTRAINT widget_qty_check CHECK (qty >= 0);
