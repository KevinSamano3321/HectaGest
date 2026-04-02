using Npgsql;

public class ConexionDB
{
    private static string cadenaConexion = "Host=db.sammgcmqqhqvxeejosfs.supabase.co;Username=postgres;Password=Hectagest123;Database=postgres;Port=5432;SSL Mode=Require;Trust Server Certificate=true";

    public static NpgsqlConnection CrearConexion()
    {
        return new NpgsqlConnection(cadenaConexion);
    }
}