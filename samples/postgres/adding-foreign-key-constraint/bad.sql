ALTER TABLE widget
  ADD CONSTRAINT widget_owner_fk
  FOREIGN KEY (owner_id) REFERENCES owner (id);
