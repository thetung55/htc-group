using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.SeedData;

/// <summary>Idempotent startup bootstrap command: syncs permissions and seeds required roles/admin account.</summary>
public sealed class SeedDataCommand : ICommand;
