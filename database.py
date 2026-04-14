import os
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

# Cargar variables de entorno desde .env
load_dotenv()

def get_db_connection():
    """
    Establece y retorna la conexión a la base de datos PostgreSQL.
    Toma las credenciales del archivo .env.
    """
    try:
        conn = psycopg2.connect(
            host=os.getenv("DB_HOST", "localhost"),
            port=os.getenv("DB_PORT", "5432"),
            dbname=os.getenv("DB_NAME", "postgres"),
            user=os.getenv("DB_USER", "postgres"),
            password=os.getenv("DB_PASSWORD", ""),
            sslmode="require" # Supabase generalmente requiere SSL
        )
        return conn
    except Exception as e:
        print(f"Error de conexión a la base de datos: {e}")
        return None

def init_db():
    """
    Portabilidad 'Plug & Play': Crea las tablas necesarias si no existen,
    permitiendo a cualquier usuario ejecutar el entorno con una DB limpia.
    """
    conn = get_db_connection()
    if conn is None:
        print("No se pudo inicializar las tablas por falta de conexión.")
        return

    try:
        cursor = conn.cursor()
        
        # 1. Tabla de lecturas de sensores
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS sensor_readings (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                fecha_registro TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                oxigeno NUMERIC,
                presion_arterial VARCHAR(20),
                ritmo_cardiaco NUMERIC,
                temperatura NUMERIC
            );
        ''')
        
        # 2. Tabla de estado de prótesis
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS prosthesis_status (
                id SERIAL PRIMARY KEY,
                battery NUMERIC,
                temperature NUMERIC,
                status VARCHAR(50),
                last_maintenance TIMESTAMP WITH TIME ZONE,
                next_maintenance TIMESTAMP WITH TIME ZONE
            );
        ''')

        # 3. Tabla de citas médicas
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS medical_appointments (
                id SERIAL PRIMARY KEY,
                title VARCHAR(255),
                date TIMESTAMP WITH TIME ZONE,
                doctor VARCHAR(255),
                type VARCHAR(50),
                location VARCHAR(255)
            );
        ''')

        conn.commit()
        cursor.close()
        print("Base de datos verificada y estructurada correctamente.")
    except Exception as e:
        print(f"Error inicializando la base de datos: {e}")
        conn.rollback()
    finally:
        conn.close()

def insert_sensor_reading(oxigeno, presion_arterial, ritmo_cardiaco, temperatura):
    """
    Inserta una nueva lectura de sensores en la base de datos.
    """
    conn = get_db_connection()
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO sensor_readings (oxigeno, presion_arterial, ritmo_cardiaco, temperatura)
                VALUES (%s, %s, %s, %s)
            ''', (oxigeno, presion_arterial, ritmo_cardiaco, temperatura))
            conn.commit()
            cursor.close()
        except Exception as e:
            print(f"Error insertando sensor reading: {e}")
        finally:
            conn.close()

def get_latest_sensor_reading():
    """
    Obtiene la última lectura registrada de sensores.
    """
    conn = get_db_connection()
    if conn:
        try:
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            cursor.execute('''
                SELECT * FROM sensor_readings 
                ORDER BY fecha_registro DESC 
                LIMIT 1
            ''')
            row = cursor.fetchone()
            cursor.close()
            return row
        except Exception as e:
            print(f"Error obteniendo sensor reading: {e}")
        finally:
            conn.close()
    return None
