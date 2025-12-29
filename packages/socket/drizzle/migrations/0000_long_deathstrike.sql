CREATE TABLE "todos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "todos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" varchar(255) NOT NULL,
	"description" varchar(255) NOT NULL,
	"completed" integer DEFAULT 0 NOT NULL
);


CREATE OR REPLACE FUNCTION notify_todos_changes()
RETURNS TRIGGER AS $$
DECLARE
    payload JSON;
BEGIN
    IF (TG_OP = 'INSERT') THEN
        payload := json_build_object(
            'table', TG_TABLE_NAME,
            'operation', 'INSERT',
            'id', NEW.id,
            'data', row_to_json(NEW)
        );
    ELSIF (TG_OP = 'UPDATE') THEN
        payload := json_build_object(
            'table', TG_TABLE_NAME,
            'operation', 'UPDATE',
            'id', NEW.id,
            'old_data', row_to_json(OLD),
            'new_data', row_to_json(NEW)
        );
    ELSIF (TG_OP = 'DELETE') THEN
        payload := json_build_object(
            'table', TG_TABLE_NAME,
            'operation', 'DELETE',
            'id', OLD.id,
            'data', row_to_json(OLD)
        );
    END IF;

    PERFORM pg_notify('todos_changes', payload::TEXT);

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;


-- Attach the trigger to the todos table for INSERT, UPDATE, DELETE operations
CREATE TRIGGER todos_changes_trigger
AFTER INSERT OR UPDATE OR DELETE ON todos
FOR EACH ROW
EXECUTE FUNCTION notify_todos_changes();