using System.Text.Json.Serialization;
using FluentValidation;
using MatForge.Api.Infrastructure;
using MatForge.Application.Features.Analytics;
using MatForge.Application.Features.Analytics.Rules;
using MatForge.Application.Features.Clubs;
using MatForge.Application.Features.Competitions;
using MatForge.Application.Features.Goals;
using MatForge.Application.Features.Lookups;
using MatForge.Application.Features.Materials;
using MatForge.Application.Features.Measurements;
using MatForge.Application.Features.Profile;
using MatForge.Application.Features.Sessions;
using MatForge.Data;
using MatForge.Data.Entities;
using MatForge.Data.Seed;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException("Connection string 'Default' not found.");
builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlServer(connectionString));
builder.Services.AddScoped<DictionarySeeder>();
builder.Services.AddScoped<DemoDataSeeder>();

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, CurrentUser>();
builder.Services.AddAuthorization();
builder.Services.AddIdentityApiEndpoints<AppUser>().AddEntityFrameworkStores<AppDbContext>();

// Check the security stamp on every request, so logout invalidates existing cookies immediately
builder.Services.Configure<SecurityStampValidatorOptions>(options => options.ValidationInterval = TimeSpan.Zero);

builder.Services.AddControllers(options => options.Filters.Add<ValidationFilter>())
    .ConfigureApiBehaviorOptions(options => options.InvalidModelStateResponseFactory = ValidationErrors.CreateResponse)
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ExceptionHandler>();
builder.Services.AddOpenApi();

builder.Services.AddScoped<IProfileService, ProfileService>();
builder.Services.AddScoped<ILookupsService, LookupsService>();
builder.Services.AddScoped<IClubService, ClubService>();
builder.Services.AddScoped<ISessionService, SessionService>();
builder.Services.AddScoped<ICompetitionService, CompetitionService>();
builder.Services.AddScoped<IGoalService, GoalService>();
builder.Services.AddScoped<IMaterialService, MaterialService>();
builder.Services.AddScoped<IMeasurementService, MeasurementService>();
builder.Services.AddScoped<IAnalyticsService, AnalyticsService>();
builder.Services.AddOptions<AnalyticsRulesOptions>()
    .Bind(builder.Configuration.GetSection(AnalyticsRulesOptions.Section))
    .ValidateOnStart();
builder.Services.AddSingleton<IValidateOptions<AnalyticsRulesOptions>, AnalyticsRulesOptionsValidator>();

// Insight rules in catalog order, which is the order of the items in each section
builder.Services.AddSingleton<IInsightRule, DominantFinisherTechniqueRule>();
builder.Services.AddSingleton<IInsightRule, DominantFinisherCategoryRule>();
builder.Services.AddSingleton<IInsightRule, RecurringLossTechniqueRule>();
builder.Services.AddSingleton<IInsightRule, RecurringLossCategoryRule>();
builder.Services.AddSingleton<IInsightRule, StrongPositionRule>();
builder.Services.AddSingleton<IInsightRule, VulnerablePositionRule>();
builder.Services.AddSingleton<IInsightRule, ImprovingWinRateRule>();
builder.Services.AddSingleton<IInsightRule, DecliningWinRateRule>();
builder.Services.AddSingleton<IInsightRule, CompetitionVsTrainingGapRule>();

builder.Services.AddScoped<IValidator<UpdateBeltsRequest>, UpdateBeltsRequestValidator>();
builder.Services.AddScoped<IValidator<SessionRequest>, SessionRequestValidator>();
builder.Services.AddScoped<IValidator<SessionListQuery>, SessionListQueryValidator>();
builder.Services.AddScoped<IValidator<CompetitionRequest>, CompetitionRequestValidator>();
builder.Services.AddScoped<IValidator<CompetitionListQuery>, CompetitionListQueryValidator>();
builder.Services.AddScoped<IValidator<GoalRequest>, GoalRequestValidator>();
builder.Services.AddScoped<IValidator<MaterialRequest>, MaterialRequestValidator>();
builder.Services.AddScoped<IValidator<MaterialListQuery>, MaterialListQueryValidator>();
builder.Services.AddScoped<IValidator<MeasurementRequest>, MeasurementRequestValidator>();
builder.Services.AddScoped<IValidator<MeasurementListQuery>, MeasurementListQueryValidator>();
builder.Services.AddScoped<IValidator<AnalyticsQuery>, AnalyticsQueryValidator>();
builder.Services.AddScoped<IValidator<AnalyticsFilterQuery>, AnalyticsFilterQueryValidator>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
    await scope.ServiceProvider.GetRequiredService<DictionarySeeder>().SeedAsync();

    // Seeds the demo user with a history ending today, when enabled
    if (app.Configuration.GetValue<bool>("Seed:DemoData"))
    {
        await scope.ServiceProvider.GetRequiredService<DemoDataSeeder>().SeedAsync(DateOnly.FromDateTime(DateTime.Now));
    }
}

app.UseExceptionHandler();

// Built frontend from wwwroot (in development Vite serves it instead)
app.UseStaticFiles();

app.MapOpenApi();
app.UseSwaggerUI(options => options.SwaggerEndpoint("/openapi/v1.json", "MatForge API"));

app.MapGet("/health", async (AppDbContext db, CancellationToken cancellationToken) =>
    await db.Database.CanConnectAsync(cancellationToken)
        ? Results.Ok()
        : Results.StatusCode(StatusCodes.Status503ServiceUnavailable));

app.UseAuthentication();
app.UseAuthorization();

var auth = app.MapGroup("/api/auth");
auth.MapIdentityApi<AppUser>();

// Logout endpoint (Identity API has none by default)
auth.MapPost("/logout", async (HttpContext context, SignInManager<AppUser> signInManager) =>
{
    // A new security stamp invalidates all the user's cookies, including those on other devices
    var user = await signInManager.UserManager.GetUserAsync(context.User);
    if (user != null)
    {
        await signInManager.UserManager.UpdateSecurityStampAsync(user);
    }

    await signInManager.SignOutAsync();
    return Results.NoContent();
});

app.MapControllers().RequireAuthorization();

// Client-side routes (/training, /goals, ...) get index.html, unknown API paths get 404
app.MapFallback("/api/{**path}", () => Results.Problem(statusCode: StatusCodes.Status404NotFound));
app.MapFallbackToFile("index.html");

app.Run();
