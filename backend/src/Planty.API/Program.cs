using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.OpenApi;
using Planty.API;
using Planty.Application;
using Planty.Application.Services;
using Planty.Infrastructure;
using Planty.Infrastructure.Data;
using Planty.Infrastructure.Services;

var builder = WebApplication.CreateBuilder(args);

// Configure logging format for Grafana Alloy
builder.Logging.ClearProviders();
builder.Logging.AddSimpleConsole(options =>
{
    options.TimestampFormat = "yyyy-MM-dd HH:mm:ss,fff - ";
});
builder.Logging.AddDebug();

// Add systemd integration for Linux service hosting
builder.Host.UseSystemd();

// Add services to the container.
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo { Title = "Planty API", Version = "v1" });
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Description = "The token from /api/auth/login"
    });
    options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference("Bearer", document)] = []
    });
});

var jwt = new JwtSettings(builder.Configuration, builder.Environment);
builder.Services.AddSingleton(jwt);
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options => options.TokenValidationParameters = jwt.ValidationParameters);

builder.Services.AddHttpClient();
builder.Services.AddSingleton(sp => ActivatorUtilities.CreateInstance<GoogleLogin>(sp, sp.GetRequiredService<IHttpClientFactory>().CreateClient()));
builder.Services.AddExceptionHandler<ErrorHandler>();

// Add application layers
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

builder.Services.AddSingleton<Thumbnails>();

// Register file storage service
builder.Services.AddSingleton<IFileStorageService>(sp =>
{
    var configuration = sp.GetRequiredService<IConfiguration>();
    var env = sp.GetRequiredService<IWebHostEnvironment>();
    
    // Get uploads path from configuration, defaulting to data/uploads
    var uploadsPath = configuration["Storage:UploadsPath"] ?? "data/uploads";
    
    // If it's a relative path, make it relative to ContentRootPath
    if (!Path.IsPathRooted(uploadsPath))
    {
        uploadsPath = Path.Combine(env.ContentRootPath, uploadsPath);
    }
    
    return new FileStorageService(uploadsPath);
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseExceptionHandler(_ => { });
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapGet("/api/health", async (PlantDbContext db, CancellationToken cancellationToken) =>
    await db.Database.CanConnectAsync(cancellationToken) ? Results.Ok(new { status = "ok" }) : Results.StatusCode(503));

// Ensure database migrations are applied (skip in Testing environment)
if (!app.Environment.IsEnvironment("Testing"))
{
    using (var scope = app.Services.CreateScope())
    {
        var context = scope.ServiceProvider.GetRequiredService<PlantDbContext>();
        DatabaseMigrator.Migrate(context);
    }
}

app.Run();

// Make the implicit Program class public so test projects can access it
public partial class Program { }