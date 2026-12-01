DROP PROCEDURE IF EXISTS patch_role;
DELIMITER ;;
CREATE PROCEDURE patch_role()
  BEGIN
    SELECT "Adding new edit_address column to role table" AS "";

    SELECT COUNT(*) INTO @test
    FROM information_schema.COLUMNS
    WHERE table_schema = DATABASE()
    AND table_name = "role"
    AND column_name = "edit_address";

    IF 0 = @test THEN
      ALTER TABLE role ADD COLUMN edit_address TINYINT(1) NOT NULL DEFAULT 1;
    END IF;

    SELECT "Adding new edit_phone column to role table" AS "";

    SELECT COUNT(*) INTO @test
    FROM information_schema.COLUMNS
    WHERE table_schema = DATABASE()
    AND table_name = "role"
    AND column_name = "edit_phone";

    IF 0 = @test THEN
      ALTER TABLE role ADD COLUMN edit_phone TINYINT(1) NOT NULL DEFAULT 1;
    END IF;
  END ;;
DELIMITER ;

CALL patch_role();
DROP PROCEDURE IF EXISTS patch_role;
