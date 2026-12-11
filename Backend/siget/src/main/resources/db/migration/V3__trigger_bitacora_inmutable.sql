-- =====================================================================
-- V3 - Endurecimiento de la bitacora: el historial es append-only
--      (RN-BIT-04). Un UPDATE o DELETE directo sobre la tabla se rechaza.
-- =====================================================================

CREATE OR REPLACE FUNCTION bitacora_solo_insertar() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'La bitacora es append-only: no se permite % sobre bitacora', TG_OP
        USING ERRCODE = 'check_violation';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_bitacora_append_only
    BEFORE UPDATE OR DELETE ON bitacora
    FOR EACH ROW
    EXECUTE FUNCTION bitacora_solo_insertar();
